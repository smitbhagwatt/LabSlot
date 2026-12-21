import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { temporaryDatabase } from '../scripts/temporaryDatabase.js';
import { createApp } from '../src/app.js';
import { connect, seedEquipment } from '../src/database.js';
import { Equipment } from '../src/models/Equipment.js';
import { Booking } from '../src/models/Booking.js';

let database, now, slot, secondDevice;
const api = request(createApp(() => now));
const post = (changes = {}) => api.post('/api/bookings').send({ ...slot, ...changes });
const cancel = id => api.patch('/api/bookings/' + id + '/cancel');

before(async () => {
  database = await temporaryDatabase();
  await connect(database.getUri('labslot_test'));
  await seedEquipment();
  const [first, second] = await Equipment.find().sort({ code: 1 });
  secondDevice = second.id;
  slot = { equipmentId: first.id, labDate: '2026-12-20', startHour: 11, teamName: 'Orbit' };
});

beforeEach(async () => {
  now = new Date('2026-12-20T10:00:00+05:30');
  await Booking.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

test('a second seed leaves three devices and a clean schedule', async () => {
  await seedEquipment();
  await api.get('/api/health').expect(200, { status: 'ok' });
  const { body } = await api.get('/api/schedule').expect(200);
  assert.equal(body.equipment.length, 3);
  assert.equal(body.date, slot.labDate);
  assert.equal(body.slots.length, 8);
  assert.equal(body.slots.filter(s => s.hasStarted).length, 2);
  assert.deepEqual(body.bookings, []);
});

test('only real dates in the seven-day window are allowed', async () => {
  for (const date of ['2026-02-30', '2026-12-19', '2026-12-27', 'invalid', '']) {
    await api.get('/api/schedule').query({ date }).expect(400);
    await post({ labDate: date }).expect(400);
  }
  await post({ labDate: '2026-12-26', startHour: 9 }).expect(201);
});

test('invalid hours, team names, IDs and server-owned fields never write a record', async () => {
  for (const startHour of [9, 10, 17, 13.5, null, '11']) await post({ startHour }).expect(400);
  for (const teamName of [' ', 'A', 'Z'.repeat(41), null, {}, 'a\nb']) await post({ teamName }).expect(400);
  for (const equipmentId of ['abc', { $ne: null }, 12]) await post({ equipmentId }).expect(400);
  await post({ status: 'cancelled' }).expect(400);
  await post({ equipmentId: new mongoose.Types.ObjectId().toString() }).expect(404);
  assert.equal(await Booking.countDocuments(), 0);
});

test('malformed JSON and unknown routes get safe JSON responses', async () => {
  const response = await api.post('/api/bookings').type('json').send('{not json').expect(400);
  assert.equal(response.body.code, 'INVALID_REQUEST');
  assert.equal(response.body.stack, undefined);
  await api.get('/api/missing').expect(404).expect('Content-Type', /json/);
});

test('reading from a fresh Express app returns the saved booking only on the right day', async () => {
  const { body } = await post({ teamName: '   Orbit  ' }).expect(201);
  assert.equal(body.teamName, 'Orbit');
  const other = request(createApp(() => now));
  const today = await other.get('/api/schedule').expect(200);
  assert.equal(today.body.bookings[0]._id, body._id);
  const tomorrow = await other.get('/api/schedule?date=2026-12-21').expect(200);
  assert.deepEqual(tomorrow.body.bookings, []);
});

test('two simultaneous writers produce one 201, one 409 and one confirmed record', async () => {
  const responses = await Promise.all([post(), post({ teamName: 'Nova' })]);
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409]);
  assert.equal(responses.find(r => r.status === 409).body.code, 'SLOT_TAKEN');
  const docs = await Booking.find({ status: 'confirmed' });
  assert.equal(docs.length, 1);
  assert.equal(docs[0].id, responses.find(r => r.status === 201).body._id);
});

test('changing just the hour, date or device does not cause a false conflict', async () => {
  await post().expect(201);
  await post({ startHour: 12 }).expect(201);
  await post({ labDate: '2026-12-21' }).expect(201);
  await post({ equipmentId: secondDevice }).expect(201);
  assert.equal(await Booking.countDocuments(), 4);
});

test('two cancellations change a booking once and preserve history on rebooking', async () => {
  const { body } = await post().expect(201);
  const results = await Promise.all([cancel(body._id), cancel(body._id)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const cancelledAt = now.toISOString();
  now = new Date(now.getTime() + 1000);
  await cancel(body._id).expect(409);
  await post({ teamName: 'Nova' }).expect(201);
  const day = await api.get('/api/schedule').expect(200);
  assert.deepEqual(day.body.bookings.map(b => b.status), ['cancelled', 'confirmed']);
  assert.equal(day.body.bookings[0].cancelledAt, cancelledAt);
  assert.equal(day.body.bookings[1].teamName, 'Nova');
});

test('only a future reservation can be cancelled', async () => {
  const { body } = await post().expect(201);
  now = new Date('2026-12-20T11:00:00+05:30');
  await cancel(body._id).expect(409);
  await cancel('bad-id').expect(400);
  await cancel(new mongoose.Types.ObjectId().toString()).expect(404);
  assert.equal((await Booking.findById(body._id)).status, 'confirmed');
});

test('valid team name with spaces and punctuation is accepted', async () => {
  const { body } = await post({ teamName: 'Team Atlas-01' }).expect(201);
  assert.equal(body.teamName, 'Team Atlas-01');
  const booking = await Booking.findById(body._id);
  assert.ok(booking);
  assert.equal(booking.teamName, 'Team Atlas-01');
});

test('team names at the minimum and maximum boundaries are accepted', async () => {
  await post({ teamName: 'AB' }).expect(201);
  const maxName = 'A'.repeat(40);
  await post({ teamName: maxName, equipmentId: secondDevice }).expect(201);
  const bookings = await Booking.find({ teamName: { $in: ['AB', maxName] } });
  assert.equal(bookings.length, 2);
  assert.ok(bookings.some(booking => booking.teamName === 'AB'));
  assert.ok(bookings.some(booking => booking.teamName === maxName));
});

test('team name with embedded tab character is rejected', async () => {
  const response = await post({ teamName: 'Team\tName' }).expect(400);
  assert.equal(response.body.code, 'INVALID_TEAM');
  assert.equal(await Booking.countDocuments(), 0);
});
