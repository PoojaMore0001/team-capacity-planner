const { describe, it, expect } = require('vitest');
const { countWorkingDays, rangesOverlap, bookedHoursOn, hasConflict } = require('./dateUtils');
describe('legacy dateUtils bug reproductions',()=>{
  it('counts both first and last weekdays: Mon-Fri is 5',()=>expect(countWorkingDays('2026-12-07','2026-12-11')).toBe(5));
  it('counts only Monday-Friday, not Saturday',()=>expect(countWorkingDays('2026-12-07','2026-12-13')).toBe(5));
  it('treats a shared endpoint as overlap',()=>expect(rangesOverlap('2026-12-07','2026-12-09','2026-12-09','2026-12-10')).toBe(true));
  it('returns zero for no bookings',()=>expect(bookedHoursOn([], '2026-12-09')).toBe(0));
  it('detects overbooking when the new date equals an existing range endpoint',()=>expect(hasConflict([{startDate:'2026-12-07',endDate:'2026-12-09',hoursPerDay:6}],{startDate:'2026-12-09',endDate:'2026-12-09',hoursPerDay:3},8)).toBe(true));
});
