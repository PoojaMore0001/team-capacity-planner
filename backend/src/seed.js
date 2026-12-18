require('dotenv').config();
const mongoose = require('mongoose');
const Member = require('./models/Member'); 
const Project = require('./models/Project');
 const Allocation = require('./models/Allocation'); 
 const Leave = require('./models/Leave');
 
 (async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI); 
        await Promise.all(
            [
                Member.deleteMany({}), 
                Project.deleteMany({}),
                Allocation.deleteMany({}), 
                Leave.deleteMany({})
            ]);

        const members = await Member.insertMany(
            [
                { name: 'Aarav Sharma', 
                    role: 'Frontend Developer',
                     dailyCapacityHours: 8 
                }, 
                { name: 'Pooja More', 
                    role: 'Full Stack Developer', 
                    dailyCapacityHours: 8 
                }, 
                { name: 'Riya Patil', 
                    role: 'QA Engineer', 
                    dailyCapacityHours: 4 
                }, 
                { name: 'Om Deshmukh', 
                    role: 'Backend Developer', 
                    dailyCapacityHours: 8 
                }, 
                { name: 'Neha Joshi', 
                    role: 'UI Designer',
                     dailyCapacityHours: 6 
                }
            ]);

        const projects = await Project.insertMany(
            [
                { name: 'Client Portal', client: 'Acme Ltd' }, 
                { name: 'Mobile App API', client: 'Northwind' }, 
                { name: 'Analytics Dashboard', client: 'Globex' }]);

        await Allocation.insertMany(
            [
                { memberId: members[0]._id, 
                    projectId: projects[0]._id, 
                    startDate: '2026-12-14', 
                    endDate: '2026-12-18', 
                    hoursPerDay: 6 
                }, 
                { memberId: members[0]._id,
                     projectId: projects[1]._id, 
                     startDate: '2026-12-16', 
                     endDate: '2026-12-17', 
                     hoursPerDay: 2 
                }, 
                { memberId: members[1]._id,
                     projectId: projects[0]._id, 
                     startDate: '2026-12-14', 
                     endDate: '2026-12-15', 
                     hoursPerDay: 4 
                },
                 { memberId: members[2]._id, 
                    projectId: projects[2]._id, 
                    startDate: '2026-12-14', 
                    endDate: '2026-12-18', 
                    hoursPerDay: 2 
                }, 
                { memberId: members[3]._id, 
                    projectId: projects[1]._id, 
                    startDate: '2026-12-15', 
                    endDate: '2026-12-18', 
                    hoursPerDay: 8 }]);


        await Leave.insertMany(
            [
                { memberId: members[1]._id, 
                    startDate: '2026-12-16', 
                    endDate: '2026-12-16', 
                    reason: 'Personal leave' 
                }, 
                { memberId: members[4]._id, 
                    startDate: '2026-12-14', 
                    endDate: '2026-12-18', 
                    reason: 'Annual leave'
                }
            ]);

        console.log('Seed complete: 5 members, 3 projects, 5 allocations, 2 leave records.');
       } catch (e) 
       { 
         console.error(e);
       } 
       finally 
       { await mongoose.disconnect(); }
})();
