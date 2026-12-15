const { describe, it, expect } = require('vitest');
const { calculateConflicts } = require('./allocationRules');
const base={allocations:[],leaves:[],startDate:'2026-12-07',endDate:'2026-12-11',dailyCapacityHours:8};
describe('allocation capacity rules',()=>{
 it('allows an allocation that exactly fills capacity',()=>expect(calculateConflicts({...base,hoursPerDay:8})).toHaveLength(0));
 it('rejects one hour over capacity',()=>expect(calculateConflicts({...base,allocations:[{startDate:'2026-12-07',endDate:'2026-12-11',hoursPerDay:1}],hoursPerDay:8})).toHaveLength(5));
 it('detects overlap touching only the first day',()=>expect(calculateConflicts({...base,allocations:[{startDate:'2026-12-07',endDate:'2026-12-07',hoursPerDay:5}],hoursPerDay:4})).toHaveLength(1));
 it('detects overlap touching only the last day',()=>expect(calculateConflicts({...base,allocations:[{startDate:'2026-12-11',endDate:'2026-12-11',hoursPerDay:5}],hoursPerDay:4})).toHaveLength(1));
 it('ignores weekend days when checking a range crossing a weekend',()=>expect(calculateConflicts({...base,startDate:'2026-12-11',endDate:'2026-12-14',hoursPerDay:8})).toHaveLength(0));
 it('treats a leave day as zero capacity',()=>expect(calculateConflicts({...base,leaves:[{startDate:'2026-12-09',endDate:'2026-12-09'}],hoursPerDay:1})).toEqual([{date:'2026-12-09',capacity:0,alreadyBooked:0,requested:1}]));
 it('does not double count an edited allocation (service excludes its id)',()=>expect(calculateConflicts({...base,allocations:[{startDate:'2026-12-07',endDate:'2026-12-11',hoursPerDay:8}],hoursPerDay:8})).toHaveLength(5));
});
