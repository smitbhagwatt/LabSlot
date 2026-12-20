import mongoose from 'mongoose';
import { HOURS } from '../labTime.js';

const schema = new mongoose.Schema({
  equipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  labDate: { type: String, required: true, index: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startHour: { type: Number, required: true, enum: HOURS },
  teamName: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  status: { type: String, required: true, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
  createdAt: { type: Date, default: Date.now },
  cancelledAt: { type: Date, default: null }
}, { versionKey: false });

// Two simultaneous inserts can both observe a free slot. MongoDB decides the
// winner. Cancelling removes only the index entry, keeping the booking history.
schema.index(
  { equipmentId: 1, labDate: 1, startHour: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' }, name: 'one_confirmed_slot' }
);

export const Booking = mongoose.model('Booking', schema);
