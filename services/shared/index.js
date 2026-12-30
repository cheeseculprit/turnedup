// Code every service needs: app setup, database connection, auth and errors.
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { parseCookie } from './cookie.js';
import { ZodError } from 'zod';

export const COOKIE = 'tu_session';
const SECRET = process.env.JWT_SECRET;

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), name: user.name }, SECRET, { expiresIn: '7d' });

export function userFromCookies(header) {
  try {
    const { sub, name } = jwt.verify(parseCookie(header, COOKIE), SECRET, { algorithms: ['HS256'] });
    return { id: sub, name };
  } catch {
    return null;
  }
}

export function requireUser(req, _res, next) {
  req.user = userFromCookies(req.headers.cookie);
  next(req.user ? undefined : new HttpError(401, 'Please sign in first.'));
}

export function requireId(req, _res, next) {
  next(mongoose.isValidObjectId(req.params.id) ? undefined : new HttpError(404, 'Not found.'));
}

export function createApp() {
  if (!SECRET) throw new Error('JWT_SECRET is not set. Start the project with "npm run dev" or "npm start".');
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '50kb' }));
  app.get('/health', (_req, res) => res.json({ ok: true }));
  return app;
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) fields[issue.path[0] ?? 'form'] ??= issue.message;
    return res.status(400).json({ error: Object.values(fields)[0], fields });
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message,
    fields: err.fields,
  });
}

// Each service owns its own database, and its own connection to it.
export const database = (name) => mongoose.createConnection(process.env.MONGO_URI, {
  dbName: `turnedup_${name}`, maxPoolSize: 10,
});

export async function start(name, server, app, port, db) {
  app.use((_req, _res, next) => next(new HttpError(404, 'Not found.')));
  app.use(errorHandler);
  await db.asPromise();
  await Promise.all(Object.values(db.models).map((m) => m.init()));
  await listen(name, server, port, process.env.SERVICE_HOST || '127.0.0.1');
}

export async function listen(name, server, port, host) {
  server.on('error', (err) => {
    console.error(`${name}: ${err.code === 'EADDRINUSE' ? `port ${port} is already in use` : err.message}`);
    process.exit(1);
  });
  await new Promise((resolve) => server.listen(port, host, resolve));
  if (process.env.SERVICE_CHILD) { // running as its own process
    process.send('ready');
    process.on('disconnect', () => process.exit(0)); // never outlive the runner script
  }
}
