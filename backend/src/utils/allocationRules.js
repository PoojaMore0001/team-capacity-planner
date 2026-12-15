const { workingDates } = require('./dateUtils');
function calculateConflicts({ allocations, leaves, startDate, endDate, hoursPerDay, dailyCapacityHours }) {
  return workingDates(startDate, endDate).flatMap(date => {
    const onLeave = leaves.some(l => l.startDate <= date && l.endDate >= date);
    const alreadyBooked = allocations.filter(a => a.startDate <= date && a.endDate >= date).reduce((sum, a) => sum + Number(a.hoursPerDay), 0);
    const capacity = onLeave ? 0 : dailyCapacityHours;
    return alreadyBooked + Number(hoursPerDay) > capacity ? [{ date, capacity, alreadyBooked, requested: Number(hoursPerDay) }] : [];
  });
}
module.exports = { calculateConflicts };
