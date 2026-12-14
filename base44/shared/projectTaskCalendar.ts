export const taskTimezone = 'America/Denver';
const msPerDay = 86400000;
export const dayString = date => date.toISOString().slice(0, 10);
export function taskToday(now = new Date()) {
  const fields = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: taskTimezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}
export function validTaskDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && dayString(new Date(day)) === day;
}
export const shiftTaskDay = (day, offset) => dayString(new Date(Date.parse(day) + offset * msPerDay));
export const taskDayDifference = (first, second) => (Date.parse(second) - Date.parse(first)) / msPerDay;
export function nextTaskDay(anchor, cadence, after) {
  if (cadence !== 'monthly') {
    const step = cadence === 'weekly' ? 7 : 1;
    return shiftTaskDay(anchor, Math.max(1, Math.floor(taskDayDifference(anchor, after) / step) + 1) * step);
  }
  const start = new Date(anchor);
  const limit = new Date(after);
  const monthOf = date => date.getUTCFullYear() * 12 + date.getUTCMonth();
  const monthDate = month => {
    const year = Math.floor(month / 12);
    const index = month % 12;
    return dayString(new Date(Date.UTC(year, index, Math.min(start.getUTCDate(), new Date(Date.UTC(year, index + 1, 0)).getUTCDate()))));
  };
  const month = Math.max(monthOf(start) + 1, monthOf(limit));
  const candidate = monthDate(month);
  return candidate > after ? candidate : monthDate(month + 1);
}