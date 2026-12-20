import mongoose from 'mongoose';
import { connect, databaseUrl, seedEquipment } from '../src/database.js';

try {
  await connect(databaseUrl);
  await seedEquipment();
  console.log('Lab equipment ready. Existing bookings were preserved.');
} catch (error) {
  console.error('Seed failed. Check MongoDB and MONGODB_URI.', error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
