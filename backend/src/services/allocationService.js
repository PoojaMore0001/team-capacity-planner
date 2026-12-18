const mongoose = require('mongoose');
const Member = require('../models/Member');
const Project = require('../models/Project');
const Allocation = require('../models/Allocation');
const Leave = require('../models/Leave');
const { workingDates, validateRange } = require('../utils/dateUtils');

function calculateConflicts({ allocations, leaves, startDate, endDate, hoursPerDay, dailyCapacityHours }) {
  return workingDates(startDate, endDate).flatMap(date => {
    const onLeave = leaves.some(l => l.startDate <= date && l.endDate >= date);
    const alreadyBooked = allocations
      .filter(a => a.startDate <= date && a.endDate >= date)
      .reduce((sum, a) => sum + Number(a.hoursPerDay), 0);
    const capacity = onLeave ? 0 : dailyCapacityHours;
    return alreadyBooked + Number(hoursPerDay) > capacity
      ? [{ date, capacity, alreadyBooked, requested: Number(hoursPerDay) }]
      : [];
  });
}

function inputError(data) {
  const rangeError = validateRange(data.startDate, data.endDate);
  if (rangeError) return rangeError;
  if (!Number.isFinite(Number(data.hoursPerDay)) || Number(data.hoursPerDay) <= 0 || Number(data.hoursPerDay) > 24) 
    return 'hoursPerDay must be greater than 0 and no more than 24.';
  return null;
}
async function conflictsFor({ member, startDate, endDate, hoursPerDay, excludeId, session })
 {
  const query = { memberId: member._id, 
                 startDate: { $lte: endDate }, 
                 endDate: { $gte: startDate } 
                };

  if (excludeId) query._id = { $ne: excludeId };
  const [allocations, leaves] = await Promise.all([
    Allocation.find(query).session(session || null).lean(),
    Leave.find(
      { memberId: member._id, 
        startDate: { $lte: endDate },
         endDate: { $gte: startDate } }).session(session || null).lean()
  ]);

  return calculateConflicts({ allocations, leaves, startDate, endDate, hoursPerDay, dailyCapacityHours: member.dailyCapacityHours });
}
async function saveAllocation(data, allocationId = null) {
  const error = inputError(data);
  if (error) 
    {
       const e = new Error(error);
        e.status = 400; 
        throw e; 
    }
  if (!mongoose.isValidObjectId(data.memberId) 
    || !mongoose.isValidObjectId(data.projectId))
     {  
        const e = new Error('Valid memberId and projectId are required.'); 
        e.status = 400;
         throw e; 
    }


  const session = await mongoose.startSession();
  let saved;
  try {
    await session.withTransaction(async () => {
      // This write makes concurrent transactions for the same member conflict/retry.

      const member = await Member.findByIdAndUpdate(data.memberId, 
        {
             $inc:
              { capacityVersion: 1 } 
        },
         {
             new: true, session
         });


      if (!member)
         {
             const e = new Error('Member not found.'); 
             e.status = 400; 
             throw e; 
        }


      const project = await Project.findById(data.projectId).session(session);

      if (!project) 
        {
             const e = new Error('Project not found.'); 
             e.status = 400; 
             throw e; 
        }

      if (allocationId) 
        {
        const exists = await Allocation.findById(allocationId).session(session);
        if (!exists) 
            {
                 const e = new Error('Allocation not found.'); 
                 e.status = 404; 
                 throw e; 
            }

        if (String(exists.memberId) !== String(data.memberId)) 
            {
              await Member.findByIdAndUpdate(exists.memberId, 
                {
                     $inc: 
                       { capacityVersion: 1 }
                },
                 { session });
        }
      }

      const conflicts = await conflictsFor(
        {  member, ...data,
             hoursPerDay: Number(data.hoursPerDay), 
             excludeId: allocationId, 
             session 
        });


      if (conflicts.length) 
        {
             const e = new Error('Allocation exceeds member capacity.'); 
             e.status = 409; 
             e.details = conflicts; 
             throw e; 
        }

      if (allocationId) {
          saved = await Allocation.findByIdAndUpdate(allocationId, 
            { ...data, hoursPerDay: Number(data.hoursPerDay) }, 
            { new: true, runValidators: true, session });
        } else 
            {
            [saved] = await Allocation.create(
                [
                    { ...data, hoursPerDay: Number(data.hoursPerDay) 

                    }
                ], { session });  // new allocation save here
      }
    });
  } finally { await session.endSession(); }
  return saved;
}
module.exports = { saveAllocation, conflictsFor };
