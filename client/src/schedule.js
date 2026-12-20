// These are calendar labels, independent of the browser's time zone.
export function formatDate(day, options) {
  return new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
}

export const fullDate = day => formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' });
export const hour = start => String(start).padStart(2, '0') + ':00';
export const timeRange = start => hour(start) + ' – ' + hour(start + 1);

export function occupation(day, equipmentId, startHour) {
  return day.bookings.find(booking => booking.status === 'confirmed' &&
    booking.equipmentId === equipmentId && booking.startHour === startHour);
}

export function availableHours(day, equipmentId) {
  return day.slots.filter(slot => !slot.hasStarted && !occupation(day, equipmentId, slot.startHour));
}
