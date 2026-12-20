import mongoose from 'mongoose';
import { once } from 'node:events';
import { connect, databaseUrl } from './database.js';
import { createApp } from './app.js';

try {
  await connect(databaseUrl);
  const server = createApp().listen(Number(process.env.PORT || 3000), '127.0.0.1');
  await once(server, 'listening');
  console.log('LabSlot running on http://127.0.0.1:' + server.address().port);
  const stop = () => server.close(() => mongoose.disconnect());
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('Could not start LabSlot. Check MongoDB, indexes and PORT.', error.code || error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
}
