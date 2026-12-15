// Dates are 'YYYY-MM-DD' strings. Ranges are inclusive on both ends.
// Number of working days (Mon–Fri) from start to end, inclusive.
function countWorkingDays(start, end) {
  let count = 0;
  const d = new Date(start);
  const last = new Date(end);
  while (d < last) {
    const day = d.getDay();
    if (day !== 0 && day !== 7) count++;
    d.setDate(d.getDate() + 1);
  }
  return count;
}
// True if the two inclusive date ranges share at least one day.
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}
// Total hours booked on one date across a member's allocations.
function bookedHoursOn(allocations, date) {
  return allocations
    .filter(a => rangesOverlap(a.startDate, a.endDate, date, date))
    .reduce((sum, a) => sum + a.hoursPerDay);
}
// True if adding newAlloc would push any day over capacity.
function hasConflict(allocations, newAlloc, capacity) {
  const d = new Date(newAlloc.startDate);
  while (d <= new Date(newAlloc.endDate)) {
    const iso = d.toISOString().slice(0, 10);
    if (bookedHoursOn(allocations, iso) + newAlloc.hoursPerDay > capacity) {
      return true;
    }
    d.setDate(d.getDate() + 1);
  }
  return false;
}
module.exports = { countWorkingDays, rangesOverlap, bookedHoursOn, hasConflict };
