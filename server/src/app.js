import express from 'express';
import { fileURLToPath } from 'node:url';
import { cancel, getSchedule, reserve } from './bookings.js';
import { handleError } from './errors.js';

const builtClient = fileURLToPath(new URL('../../client/dist/', import.meta.url));

export function createApp(now = () => new Date()) {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '4kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.get('/api/schedule', async (req, res) => {
    res.json(await getSchedule(req.query.date, now()));
  });
  app.post('/api/bookings', async (req, res) => {
    res.status(201).json(await reserve(req.body, now()));
  });
  app.patch('/api/bookings/:id/cancel', async (req, res) => {
    res.json(await cancel(req.params.id, now()));
  });

  app.use(express.static(builtClient));
  app.use((req, res) => res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route.' }));
  app.use(handleError);
  return app;
}
