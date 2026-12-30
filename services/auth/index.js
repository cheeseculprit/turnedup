// Auth service: accounts and sessions.
import http from 'node:http';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { COOKIE, HttpError, createApp, database, requireId, requireUser, signToken, start } from '@turnedup/shared';

const db = database('auth');
const User = db.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  photo: String, // a small square JPEG as a data URL
}, { timestamps: true }));

const domain = process.env.ALLOWED_EMAIL_DOMAIN?.trim().toLowerCase().replace(/^@/, '');

const email = z.string('Enter your email.').trim().toLowerCase().pipe(z.email('Enter a valid email address.'));
const Login = z.object({ email, password: z.string('Enter your password.').min(1, 'Enter your password.').max(200) });
const Register = z.object({
  name: z.string('Enter your name.').trim().min(2, 'Enter your name.').max(50, 'Keep your name under 50 characters.'),
  email: domain ? email.refine((e) => e.endsWith(`@${domain}`), `Use your @${domain} email.`) : email,
  password: z.string('Choose a password.').min(8, 'Use at least 8 characters.')
    .refine((p) => Buffer.byteLength(p) <= 72, 'That password is too long.'),
});

const Photo = z.object({
  photo: z.string('Choose a photo.').max(45_000, 'That photo is too big.')
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/, 'Use a JPG photo.'),
});

const show = (user) => ({ id: user._id, name: user.name, email: user.email, photo: user.photo });
const cookieOptions = {
  httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.COOKIE_SECURE === 'true',
};
const signIn = (res, user) =>
  res.cookie(COOKIE, signToken(user), { ...cookieOptions, maxAge: 7 * 864e5 })
    .json({ user: show(user) });

// Counts failed tries per person and address, so a shared campus network isn't locked out.
const loginLimit = rateLimit({
  windowMs: 15 * 60e3, limit: 10, skipSuccessfulRequests: true, legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email).toLowerCase().trim()}`,
  message: { error: 'Too many tries. Wait 15 minutes and try again.' },
});

const app = createApp();
const DUMMY_HASH = bcrypt.hashSync('no such user', 10);

app.post('/api/auth/register', async (req, res) => {
  const { password, ...data } = Register.parse(req.body ?? {});
  try {
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(password, 10) });
    signIn(res.status(201), user);
  } catch (err) {
    if (err.code !== 11000) throw err;
    const message = 'That email already has an account. Sign in instead.';
    throw new HttpError(409, message, { email: message });
  }
});

app.post('/api/auth/login', loginLimit, async (req, res) => {
  const data = Login.parse(req.body ?? {});
  const user = await User.findOne({ email: data.email });
  const ok = await bcrypt.compare(data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Email or password is wrong.');
  signIn(res, user);
});

app.post('/api/auth/logout', (_req, res) => res.clearCookie(COOKIE, cookieOptions).json({ ok: true }));

app.get('/api/auth/me', requireUser, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, 'Please sign in first.');
  res.json({ user: show(user) });
});

app.put('/api/auth/photo', requireUser, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, Photo.parse(req.body ?? {}), { returnDocument: 'after' });
  if (!user) throw new HttpError(401, 'Please sign in first.');
  res.json({ user: show(user) });
});

// A public profile is a name and a photo. Email stays private.
app.get('/api/auth/people/:id', requireId, async (req, res) => {
  const user = await User.findById(req.params.id).select('name');
  if (!user) throw new HttpError(404, 'This person is no longer here.');
  res.json({ person: { id: user._id, name: user.name } });
});

// Anyone can see the photo beside a post, so this gives out the picture and nothing else.
app.get('/api/auth/photo/:id', requireId, async (req, res) => {
  const user = await User.findById(req.params.id).select('photo');
  if (!user?.photo) throw new HttpError(404, 'No photo.');
  res.set('Cache-Control', 'public, max-age=300').type('jpeg')
    .send(Buffer.from(user.photo.split(',')[1], 'base64'));
});

await start('auth', http.createServer(app), app, process.env.AUTH_PORT, db);
