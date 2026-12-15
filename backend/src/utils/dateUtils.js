// Date-only helpers. Never parse YYYY-MM-DD with local timezone semantics.
function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date;
}
function addDays(date, amount = 1) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + amount);
  return copy;
}
function toISO(date) { return date.toISOString().slice(0, 10); }
function isWorkingDay(date) { const day = date.getUTCDay(); return day >= 1 && day <= 5; }
function eachDate(start, end) {
  const first = parseDateOnly(start), last = parseDateOnly(end);
  if (!first || !last || first > last) return [];
  const dates = [];
  for (let d = first; d <= last; d = addDays(d)) dates.push(toISO(d));
  return dates;
}
function workingDates(start, end) {
  return eachDate(start, end).filter(s => isWorkingDay(parseDateOnly(s)));
}
function validateRange(startDate, endDate) {
  if (!parseDateOnly(startDate) || !parseDateOnly(endDate)) return 'Dates must be valid YYYY-MM-DD calendar dates.';
  if (endDate < startDate) return 'endDate must be on or after startDate.';
  if (workingDates(startDate, endDate).length === 0) return 'Date range must include at least one working day (Monday-Friday).';
  return null;
}
function rangesOverlap(aStart, aEnd, bStart, bEnd) { return aStart <= bEnd && bStart <= aEnd; }
module.exports = { parseDateOnly, addDays, toISO, isWorkingDay, eachDate, workingDates, validateRange, rangesOverlap };
