import { isObjectIdOrHexString } from 'mongoose';
import { ApiError } from './errors.js';
import { labClock, HOURS } from './labTime.js';
import { Equipment } from './models/Equipment.js';
import { Booking } from './models/Booking.js';

function checkId(value) {
  if (typeof value !== 'string' || !isObjectIdOrHexString(value)) {
    throw new ApiError(400, 'INVALID_ID', 'Use a valid 24-character ID.');
  }
}

function checkDate(day, clock) {
  if (!clock.dates.includes(day)) {
    throw new ApiError(400, 'INVALID_DATE', 'Choose a date in the next seven lab days, including today.');
  }
}

export async function getSchedule(day, now) {
  const clock = labClock(now);
  const date = day === undefined ? clock.dates[0] : day;
  checkDate(date, clock);
  const [equipment, bookings] = await Promise.all([
    Equipment.find().sort({ name: 1 }).lean(),
    Booking.find({ labDate: date }).sort({ startHour: 1, createdAt: 1 }).lean()
  ]);
  const slots = HOURS.map(startHour => ({ startHour, hasStarted: clock.hasStarted(date, startHour) }));
  return { date, dates: clock.dates, slots, equipment, bookings };
}

const bookingFields = ['equipmentId', 'labDate', 'startHour', 'teamName'];

export async function reserve(body, now) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(key => !bookingFields.includes(key))) {
    throw new ApiError(400, 'INVALID_BODY', 'Send only the device, date, hour and team name.');
  }
  const { equipmentId, labDate, startHour, teamName } = body;
  checkId(equipmentId);
  const clock = labClock(now);
  checkDate(labDate, clock);
  if (!HOURS.includes(startHour) || clock.hasStarted(labDate, startHour)) {
    throw new ApiError(400, 'INVALID_HOUR', 'Choose a future start between 09:00 and 16:00 IST.');
  }
  if (typeof teamName !== 'string' || teamName.trim().length < 2 || teamName.trim().length > 40 ||
      /\p{Cc}/u.test(teamName)) {
    throw new ApiError(400, 'INVALID_TEAM', 'Enter a team name with 2 to 40 characters on one line.');
  }
  if (!await Equipment.exists({ _id: equipmentId })) {
    throw new ApiError(404, 'DEVICE_MISSING', 'This equipment is no longer available.');
  }
  try {
    return await Booking.create({ equipmentId, labDate, startHour, teamName: teamName.trim(), createdAt: now });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.equipmentId) {
      throw new ApiError(409, 'SLOT_TAKEN', 'Another team just reserved this slot. Choose another time.');
    }
    throw error;
  }
}

export async function cancel(id, now) {
  checkId(id);
  const { dates, hasStarted } = labClock(now);
  const remaining = HOURS.filter(hour => !hasStarted(dates[0], hour));
  // Test the status and time in the update itself. Two clicks cannot
  // overwrite the original cancellation time.
  const updated = await Booking.findOneAndUpdate(
    {
      _id: id, status: 'confirmed',
      $or: [
        { labDate: { $gt: dates[0] } },
        { labDate: dates[0], startHour: { $in: remaining } }
      ]
    },
    { $set: { status: 'cancelled', cancelledAt: now } },
    { returnDocument: 'after' }
  );
  if (updated) return updated;
  if (!await Booking.exists({ _id: id })) {
    throw new ApiError(404, 'BOOKING_MISSING', 'This reservation could not be found.');
  }
  throw new ApiError(409, 'CANNOT_CANCEL', 'This booking was already cancelled or has started.');
}
