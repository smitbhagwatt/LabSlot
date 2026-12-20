import { once } from 'node:events';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connect, seedEquipment } from '../src/database.js';
import { labClock } from '../src/labTime.js';
import { Equipment } from '../src/models/Equipment.js';
import { Booking } from '../src/models/Booking.js';
import { temporaryDatabase } from './temporaryDatabase.js';

async function sampleBookings() {
  const devices = await Equipment.find().lean();
  const { dates } = labClock(new Date());
  const examples = [
    ['RK-01', 10, 'Circuit Lab'], ['OS-01', 11, 'Pulse'],
    ['TA-01', 13, 'Team Orion'], ['RK-01', 15, 'Pathfinder']
  ];
  for (const labDate of dates.slice(0, 2)) {
    for (const [code, startHour, teamName] of examples) {
      const equipmentId = devices.find(item => item.code === code)._id;
      await Booking.create({ equipmentId, labDate, startHour, teamName });
    }
  }
}

const database = await temporaryDatabase();
try {
  await connect(database.getUri('labslot_demo'));
  await seedEquipment();
  await sampleBookings();
  const server = createApp().listen(Number(process.env.PORT || 3000), '127.0.0.1');
  await once(server, 'listening');
  console.log('LabSlot demo at http://127.0.0.1:' + server.address().port);
  console.log('Temporary database. Demo bookings disappear when this process stops.');
  const stop = () => server.close();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  await once(server, 'close');
} finally {
  await mongoose.disconnect();
  await database.stop();
}
