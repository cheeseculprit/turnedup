// Items service: lost and found posts, photos, search and matching.
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { HttpError, createApp, database, requireId, requireUser, start } from '@turnedup/shared';

const CATEGORIES = ['electronics', 'keys', 'cards', 'bags', 'bottles', 'clothing', 'books', 'accessories', 'other'];
const PAGE = 12;
const db = database('items');

const schema = new mongoose.Schema({
  type: { type: String, enum: ['lost', 'found'], required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, enum: CATEGORIES, required: true },
  location: { type: String, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD, a calendar day with no time zone
  image: String,
  status: { type: String, enum: ['open', 'returned'], default: 'open' },
  ownerId: { type: String, required: true, index: true },
  ownerName: { type: String, required: true },
}, { timestamps: true });
schema.index({ status: 1, createdAt: -1 });
schema.index({ status: 1, category: 1, type: 1 });
schema.set('toJSON', {
  versionKey: false,
  transform: (_doc, { _id, ...rest }) => ({ id: String(_id), ...rest }),
});
const Item = db.model('Item', schema);

// Photos live in the database, because free hosts wipe their disk on every restart.
const Photo = db.model('Photo', new mongoose.Schema({
  _id: String, // the file name, such as 3f2a….jpg
  data: { type: Buffer, required: true },
}, { versionKey: false }));

const ItemInput = z.object({
  type: z.enum(['lost', 'found'], 'Choose lost or found.'),
  title: z.string('Say what the item is.').trim().min(3, 'Say what the item is.').max(80, 'Keep the title under 80 characters.'),
  description: z.string().trim().max(1000, 'Keep the description under 1000 characters.').default(''),
  category: z.enum(CATEGORIES, 'Choose a category.'),
  location: z.string('Say where on campus.').trim().min(2, 'Say where on campus.').max(80, 'Keep the place under 80 characters.'),
  date: z.iso.date('Choose a date.')
    .refine((d) => Date.parse(d) <= Date.now() + 864e5, 'The date can’t be in the future.'),
  removeImage: z.stringbool().optional(),
});
const Query = z.object({
  q: z.string().trim().max(100).default(''),
  type: z.enum(['lost', 'found']).optional(),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(['open', 'returned']).default('open'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const receive = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5e6, files: 1 } }).single('image');
const upload = (req, res, next) => receive(req, res, (err) => {
  if (!(err instanceof multer.MulterError)) return next(err);
  const message = err.code === 'LIMIT_FILE_SIZE' ? 'Photos can be up to 5 MB.' : 'That photo could not be read.';
  next(new HttpError(400, message, { image: message }));
});

// Trust the file's bytes, not the name or type the browser sent.
function imageExtension(buf) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
}
async function saveImage(file) {
  const ext = imageExtension(file.buffer);
  if (!ext) throw new HttpError(400, 'Use a JPG, PNG or WebP photo.', { image: 'Use a JPG, PNG or WebP photo.' });
  const name = `${randomUUID()}.${ext}`;
  await Photo.create({ _id: name, data: file.buffer });
  return `/uploads/${name}`;
}
const deleteImage = (url) => url && Photo.deleteOne({ _id: url.split('/').pop() });

async function ownItem(req) {
  const item = await Item.findById(req.params.id);
  if (!item) throw new HttpError(404, 'This post is no longer here.');
  if (item.ownerId !== req.user.id) throw new HttpError(403, 'Only the person who posted this can change it.');
  return item;
}

const words = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const app = createApp();
app.get('/uploads/:name', async (req, res) => {
  const photo = await Photo.findById(req.params.name).lean();
  if (!photo) throw new HttpError(404, 'Not found.');
  res.set({ 'Cache-Control': 'public, max-age=2592000, immutable', 'X-Content-Type-Options': 'nosniff' })
    .type(photo._id.split('.').pop()).send(Buffer.from(photo.data.buffer));
});

app.get('/api/items', async (req, res) => {
  const { q, page, ...filter } = Query.parse(req.query);
  for (const key in filter) if (filter[key] === undefined) delete filter[key];
  const terms = q.split(/\s+/).filter(Boolean).map((w) => new RegExp(escapeRegex(w), 'i'));
  if (terms.length) {
    filter.$and = terms.map((t) => ({ $or: [{ title: t }, { description: t }, { location: t }, { category: t }] }));
  }
  const [items, total] = await Promise.all([
    Item.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE).limit(PAGE),
    Item.countDocuments(filter),
  ]);
  res.json({ items, total, hasMore: page * PAGE < total });
});

app.get('/api/items/stats', async (_req, res) => {
  const [lost, found, returned, recovered] = await Promise.all([
    Item.countDocuments({ status: 'open', type: 'lost' }),
    Item.countDocuments({ status: 'open', type: 'found' }),
    Item.countDocuments({ status: 'returned', type: 'found' }),
    Item.countDocuments({ status: 'returned', type: 'lost' }),
  ]);
  res.json({ lost, found, returned, recovered });
});

app.get('/api/items/mine', requireUser, async (req, res) => {
  res.json({ items: await Item.find({ ownerId: req.user.id }).sort({ createdAt: -1 }).limit(200) });
});

app.get('/api/items/by/:id', requireId, async (req, res) => {
  res.json({ items: await Item.find({ ownerId: req.params.id }).sort({ createdAt: -1 }).limit(200) });
});

app.get('/api/items/:id', requireId, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new HttpError(404, 'This post is no longer here.');
  res.json({ item });
});

// Posts of the opposite type in the same category, closest wording first.
app.get('/api/items/:id/matches', requireId, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new HttpError(404, 'This post is no longer here.');
  if (item.status === 'returned') return res.json({ items: [] });
  const mine = words(`${item.title} ${item.description} ${item.location}`);
  const others = await Item.find({
    status: 'open', category: item.category, type: item.type === 'lost' ? 'found' : 'lost',
  }).sort({ createdAt: -1 }).limit(100);
  const score = (o) => [...words(`${o.title} ${o.description} ${o.location}`)].filter((w) => mine.has(w)).length;
  res.json({
    items: others.map((o) => [score(o), o]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, o]) => o),
  });
});

const postLimit = rateLimit({
  windowMs: 60 * 60e3, limit: 30, legacyHeaders: false, keyGenerator: (req) => req.user.id,
  message: { error: 'That’s a lot of posts. Try again in an hour.' },
});

app.post('/api/items', requireUser, postLimit, upload, async (req, res) => {
  const { removeImage: _, ...data } = ItemInput.parse(req.body ?? {});
  const image = req.file && await saveImage(req.file);
  const item = await Item.create({ ...data, image, ownerId: req.user.id, ownerName: req.user.name });
  res.status(201).json({ item });
});

app.put('/api/items/:id', requireUser, requireId, upload, async (req, res) => {
  const item = await ownItem(req);
  const { removeImage, ...data } = ItemInput.parse(req.body ?? {});
  const old = item.image;
  if (req.file) item.image = await saveImage(req.file);
  else if (removeImage) item.image = undefined;
  await item.set(data).save();
  if (old !== item.image) await deleteImage(old);
  res.json({ item });
});

app.patch('/api/items/:id/status', requireUser, requireId, async (req, res) => {
  const { status } = z.object({ status: z.enum(['open', 'returned']) }).parse(req.body ?? {});
  const item = await ownItem(req);
  await item.set({ status }).save();
  res.json({ item });
});

app.delete('/api/items/:id', requireUser, requireId, async (req, res) => {
  const item = await ownItem(req);
  await item.deleteOne();
  await deleteImage(item.image);
  res.json({ ok: true });
});

await start('items', http.createServer(app), app, process.env.ITEMS_PORT, db);
