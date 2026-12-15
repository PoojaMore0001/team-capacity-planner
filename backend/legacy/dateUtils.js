// Dates are 'YYYY-MM-DD' strings. Ranges are inclusive on both ends.
function parseUTC(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}
function countWorkingDays(start, end) {
  const first = parseUTC(start), last = parseUTC(end);
  if (!first || !last || first > last) return 0;
  let count = 0;
  for (let d = first; d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.getUTCDay();
    if (day >= 1 && day <= 5) count++;
  }
  return count;
}
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}
function bookedHoursOn(allocations, date) {
  return allocations
    .filter(a => rangesOverlap(a.startDate, a.endDate, date, date))
    .reduce((sum, a) => sum + Number(a.hoursPerDay), 0);
}
function hasConflict(allocations, newAlloc, capacity) {
  const first = parseUTC(newAlloc.startDate), last = parseUTC(newAlloc.endDate);
  if (!first || !last || first > last) return false;
  for (let d = first; d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.getUTCDay();
    if (day === 0 || day === 6) continue;
    const iso = d.toISOString().slice(0, 10);
    if (bookedHoursOn(allocations, iso) + Number(newAlloc.hoursPerDay) > capacity) return true;
  }
  return false;
}
module.exports = { countWorkingDays, rangesOverlap, bookedHoursOn, hasConflict };
