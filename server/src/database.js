import mongoose from 'mongoose';
import { Booking } from './models/Booking.js';
import { Equipment } from './models/Equipment.js';

export const databaseUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labslot';

export async function connect(url) {
  await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Equipment.init(), Booking.init()]);
}

export async function seedEquipment() {
  const items = [
    { code: 'RK-01', name: 'ESP32 rover kit' },
    { code: 'TA-01', name: 'Thermal array' },
    { code: 'OS-01', name: 'Oscilloscope' }
  ];
  for (const item of items) {
    await Equipment.updateOne({ code: item.code }, { $setOnInsert: item }, { upsert: true });
  }
}
