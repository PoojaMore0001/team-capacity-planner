const express = require('express');
const mongoose = require('mongoose');
const Member = require('../models/Member');
const Project = require('../models/Project');
const Allocation = require('../models/Allocation');
const Leave = require('../models/Leave');
 const { saveAllocation } = 
    require('../services/allocationService');
const { workingDates, validateRange, parseDateOnly, addDays, toISO } = 
    require('../utils/dateUtils');
const router = express.Router();


//common helper function // automatically handle the error in async routes in exxpress 
//for to get data in database when mongodb connection fails it handles
function asyncRoute(fn) {
   return (req, res, next) => 
    Promise.resolve(fn(req, res, next)) 
   .catch(next); }


function requireFields(body, fields) 
{
   return fields.filter(f => 
     body[f] === undefined || body[f] === '').map(f => `${f} is required`); }


   //get for members
   //fetch members info from mongodb and send to the frontend
router.get('/members', asyncRoute(async (req, res) => 
  res.json(
    await Member.find()
    .select('-capacityVersion')
    .sort('name'))));


//post for members - to create new team member
router.post('/members', asyncRoute(async (req, res) => {
  const missing = requireFields(req.body, [
      'name', 
      'role', 
      'dailyCapacityHours']); 

    if (missing.length)
       return res.status(400).json({
         message: missing.join(', ') 
      });
  res.status(201).json(await Member.create(req.body));
}));



//get for projects
//fetch project doc from mongodb
router.get('/projects', asyncRoute(async (req, res) => 
  res.json(await Project.find().sort('name'))));


//post for projects
router.post('/projects', asyncRoute(async (req, res) => {
  const missing = requireFields(req.body, ['name', 'client']); 
  if (missing.length) return res.status(400).json(
    {
       message: missing.join(', ') 
    });
  res.status(201).json(await Project.create(req.body));
}));


//get for leaves
router.get('/leaves', asyncRoute(async (req, res) => 
  res.json(await Leave.find().populate('memberId', 'name').sort('startDate'))));


//post for leaves
router.post('/leaves', asyncRoute(async (req, res) => {
  const missing = requireFields(req.body, ['memberId', 'startDate', 'endDate']);
   if (missing.length) return res.status(400).json({ message: missing.join(', ') });

 
   const err = validateRange
      (req.body.startDate, req.body.endDate); 
  if (err)
     return res.status(400).json({ message: err });
  if (!mongoose.isValidObjectId(req.body.memberId)) return res.status(400).json(
    {
       message: 'Member not found.'
     });
    


  const session = await mongoose.startSession(); 
  let created;
  try {
    await session.withTransaction(async () => {

      const member = await Member.findByIdAndUpdate(req.body.memberId,
         {
           $inc: { capacityVersion: 1 } 
          },
           {
             new: true, session
           });


      if (!member) { 
        const e = new Error('Member not found.'); 
        e.status = 400; throw e; 
      }


      const allocations = await Allocation.find(
        {
           memberId: member._id, 
           startDate: { $lte: req.body.endDate }, 
           endDate: { $gte: req.body.startDate } 
        }).session(session).lean();
        
      const conflicts = workingDates(req.body.startDate, req.body.endDate).flatMap(date => 
        {
           const booked = allocations.filter(a =>
             a.startDate <= date && a.endDate >= date)
             .reduce((sum, a) => sum + a.hoursPerDay, 0); 
             return booked > 0 ? 
        [
          {
             date, 
             capacity: 0, 
             alreadyBooked: booked, 
             requested: 0
           }
        ] : []; });


      if (conflicts.length) { 
        const e = new Error('Cannot add leave while the member has allocations on those days.'); 
        e.status = 409; 
        e.details = conflicts;
         throw e; }

      [created] = await Leave.create(
        [
          { ...req.body }
        ], { session });
    });


  } finally
      { await session.endSession(); }
       res.status(201).json(created);
}));


//get for allocations 
router.get('/allocations', asyncRoute(async (req, res) => 
  res.json(await Allocation.find()
        .populate('memberId', 'name role dailyCapacityHours')
        .populate('projectId', 'name client')
        .sort('startDate'))));

//post for allocations
router.post('/allocations', asyncRoute(async (req, res) => 
  res.status(201).json(await saveAllocation(req.body))));

//put for allocations
router.put('/allocations/:id', asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) 
    return res.status(400).json(
  {
     message: 'Invalid allocation id.'
   }
  );
  res.json(await saveAllocation(req.body, req.params.id));
}));


// delete
router.delete('/allocations/:id', asyncRoute(async (req, res) => {
  const item = await Allocation.findByIdAndDelete(req.params.id); 
  if (!item) return res.status(404).json(
    {
       message: 'Allocation not found.'
     });

  await Member.findByIdAndUpdate(item.memberId, { $inc: { capacityVersion: 1 } });
   res.json(
    { message: 'Allocation deleted.' }
  );
}));


//get
router.get('/members/:id/availability', asyncRoute(async (req, res) => {
  const { from, to } = req.query;
   const err = validateRange(from, to); 

  if (err)
     return res.status(400).json(
    {
       message: err
       });

  const member = await Member.findById(req.params.id);
   if (!member) 
      return res.status(404).json(
    { message: 'Member not found.' });



  const [allocations, leaves] = await Promise.all(
     [
        Allocation.find(
          {
             memberId: member._id, 
             startDate: { $lte: to }, 
             endDate: { $gte: from } 
          }).lean(),
           Leave.find(
          {
             memberId: member._id, 
             startDate: { $lte: to }, 
             endDate: { $gte: from } 
          }).lean()]);



  const days = workingDates(from, to).map(date =>
     {
       const onLeave = leaves.some(l => l.startDate <= date && l.endDate >= date); 
       const bookedHours = allocations.filter(a => a.startDate <= date && a.endDate >= date).reduce((s, a) => s + a.hoursPerDay, 0); 
       const capacity = onLeave ? 0 : member.dailyCapacityHours; 
       return { date, capacity, bookedHours, freeHours: Math.max(0, capacity - bookedHours), onLeave };
     });
       res.json(
        {
           member: { id: member._id, 
                     name: member.name }, 
                     days 
        });
}));


//get
router.get('/reports/utilization', asyncRoute(async (req, res) => {

  const { weekStart } = req.query; const start = parseDateOnly(weekStart);

  if (!start || start.getUTCDay() !== 1) 
    return res.status(400).json(
  {
     message: 'weekStart must be a Monday in YYYY-MM-DD format.'
   });


  const dates = workingDates(weekStart, toISO(addDays(start, 4)));


  const from = dates[0], to = dates[4]; 
  const [members, allocations, leaves] = await Promise.all(
    [
      Member.find().lean(), 
      Allocation.find(
        { 
          startDate: { $lte: to }, 
          endDate: { $gte: from } }).lean(), 
          Leave.find({ startDate: { $lte: to }, 
          endDate: { $gte: from } 
        }).lean()]);


  const report = members.map(m => 
    {
       let availableHours = 0,  bookedHours = 0; 

       for (const date of dates) 
        {
           const leave = leaves.some(l => String(l.memberId) === String(m._id) && l.startDate <= date && l.endDate >= date);
           const capacity = leave ? 0 : m.dailyCapacityHours; 
           const booked = allocations.filter(a => 
             String(a.memberId) === String(m._id) && a.startDate <= date && a.endDate >= date).reduce((s, a) => s + a.hoursPerDay, 0); 
             availableHours += capacity; bookedHours += booked; 
          }
          
          const rawUtilization = availableHours === 0 ? 0 : bookedHours / availableHours * 100; 
          const utilization = Math.round(rawUtilization); 
          return {
                memberId: m._id, 
                name: m.name, 
                role: m.role, 
                availableHours, 
                bookedHours, 
                utilizationPercent: utilization,
                 status: availableHours === 0 ? 'on leave' : rawUtilization > 100 ? 'over' : rawUtilization >= 70 ? 'healthy' : 'under' };
         });
  res.json(
     {
       weekStart: from, 
       weekEnd: to, 
       members: report });
}));
module.exports = router;
