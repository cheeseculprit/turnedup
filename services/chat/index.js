// Chat service: private conversations about an item, delivered live over Socket.IO.
import http from 'node:http';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { z } from 'zod';
import { HttpError, createApp, database, requireId, requireUser, start, userFromCookies } from '@turnedup/shared';

const PAGE = 40;
const db = database('chat');

const chatSchema = new mongoose.Schema({
  // A copy of the item, so the conversation still makes sense if the post is deleted.
  item: { id: String, title: String, type: { type: String }, category: String, image: String },
  starterId: { type: String, required: true },
  people: [{ _id: false, id: String, name: String }],
  unread: { type: Map, of: Number, default: {} },
  readAt: { type: Map, of: Date, default: {} },
  lastMessage: { type: new mongoose.Schema({ text: String, senderId: String, at: Date }, { _id: false }) },
}, { timestamps: true });
chatSchema.index({ 'item.id': 1, starterId: 1 }, { unique: true });
chatSchema.index({ 'people.id': 1, 'lastMessage.at': -1 });
const Chat = db.model('Chat', chatSchema);

const messageSchema = new mongoose.Schema({
  chatId: { type: mongoose.ObjectId, required: true },
  senderId: { type: String, required: true },
  text: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
messageSchema.index({ chatId: 1, _id: -1 });
const Message = db.model('Message', messageSchema);

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, { serveClient: false, maxHttpBufferSize: 1e4 });

const room = (userId) => `user:${userId}`;
const isOnline = (userId) => io.sockets.adapter.rooms.has(room(userId));
const other = (chat, userId) => chat.people.find((p) => p.id !== userId);

const showChat = (chat, userId) => ({
  id: String(chat._id),
  item: chat.item,
  other: { ...other(chat, userId).toObject(), online: isOnline(other(chat, userId).id) },
  otherReadAt: chat.readAt.get(other(chat, userId).id) ?? null,
  unread: chat.unread.get(userId) ?? 0,
  lastMessage: chat.lastMessage ?? null,
});
const showMessage = (m) => ({
  id: String(m._id), chatId: String(m.chatId), senderId: m.senderId, text: m.text, at: m.createdAt,
});

async function myChat(req) {
  const chat = await Chat.findOne({ _id: req.params.id, 'people.id': req.user.id });
  if (!chat) throw new HttpError(404, 'That conversation doesn’t exist.');
  return chat;
}

app.use('/api/chats', requireUser);

app.get('/api/chats', async (req, res) => {
  const chats = await Chat.find({ 'people.id': req.user.id, lastMessage: { $exists: true } })
    .sort({ 'lastMessage.at': -1 }).limit(100);
  res.json({ chats: chats.map((c) => showChat(c, req.user.id)) });
});

// Opens the conversation about an item, or creates it the first time.
app.post('/api/chats', async (req, res) => {
  const { itemId } = z.object({ itemId: z.string().regex(/^[a-f\d]{24}$/i) }).parse(req.body ?? {});
  const key = { 'item.id': itemId, starterId: req.user.id };
  let chat = await Chat.findOne(key);
  if (!chat) {
    const reply = await fetch(`${process.env.ITEMS_URL}/api/items/${itemId}`, { signal: AbortSignal.timeout(5000) });
    if (reply.status === 404) throw new HttpError(404, 'This post is no longer here.');
    if (!reply.ok) throw new Error(`items service replied ${reply.status}`);
    const { item } = await reply.json();
    if (item.ownerId === req.user.id) throw new HttpError(400, 'This is your own post.');
    if (item.status === 'returned') throw new HttpError(409, 'This item is already back with its owner.');
    const { id, title, type, category, image } = item;
    try {
      chat = await Chat.create({
        item: { id, title, type, category, image },
        starterId: req.user.id,
        people: [{ id: req.user.id, name: req.user.name }, { id: item.ownerId, name: item.ownerName }],
      });
    } catch (err) {
      if (err.code !== 11000) throw err; // a double tap created it first
      chat = await Chat.findOne(key);
    }
  }
  res.json({ chat: showChat(chat, req.user.id) });
});

app.get('/api/chats/:id', requireId, async (req, res) => {
  res.json({ chat: showChat(await myChat(req), req.user.id) });
});

app.get('/api/chats/:id/messages', requireId, async (req, res) => {
  const chat = await myChat(req);
  const { before } = z.object({ before: z.string().regex(/^[a-f\d]{24}$/i).optional() }).parse(req.query);
  const found = await Message.find({ chatId: chat._id, ...(before && { _id: { $lt: before } }) })
    .sort({ _id: -1 }).limit(PAGE + 1);
  const hasMore = found.length > PAGE;
  res.json({ messages: found.slice(0, PAGE).reverse().map(showMessage), hasMore });
});

const sendLimit = rateLimit({
  windowMs: 60e3, limit: 40, legacyHeaders: false, keyGenerator: (req) => req.user.id,
  message: { error: 'You’re sending messages too fast. Wait a moment.' },
});

app.post('/api/chats/:id/messages', requireId, sendLimit, async (req, res) => {
  const { text } = z.object({
    text: z.string().trim().min(1, 'Write a message first.').max(2000, 'Keep messages under 2000 characters.'),
  }).parse(req.body ?? {});
  const chat = await myChat(req);
  const to = other(chat, req.user.id).id;
  const message = await Message.create({ chatId: chat._id, senderId: req.user.id, text });
  await Chat.updateOne({ _id: chat._id }, {
    $set: { lastMessage: { text: text.slice(0, 140), senderId: req.user.id, at: message.createdAt } },
    $inc: { [`unread.${to}`]: 1 },
  });
  const shown = showMessage(message);
  io.to(room(to)).to(room(req.user.id)).emit('message', shown);
  res.status(201).json({ message: shown });
});

app.post('/api/chats/:id/read', requireId, async (req, res) => {
  const chat = await myChat(req);
  const at = new Date();
  await Chat.updateOne({ _id: chat._id }, { $set: { [`unread.${req.user.id}`]: 0, [`readAt.${req.user.id}`]: at } });
  io.to(room(other(chat, req.user.id).id)).emit('read', { chatId: String(chat._id), at });
  io.to(room(req.user.id)).emit('unread-changed');
  res.json({ ok: true });
});

// --- live connection ---
io.use((socket, next) => {
  socket.data.user = userFromCookies(socket.handshake.headers.cookie);
  next(socket.data.user ? undefined : new Error('unauthorized'));
});

async function announce(userId, online) {
  const chats = await Chat.find({ 'people.id': userId, lastMessage: { $exists: true } }, 'people').limit(200);
  const rooms = [...new Set(chats.map((c) => room(other(c, userId).id)))];
  if (rooms.length) io.to(rooms).emit('presence', { userId, online });
}

io.on('connection', (socket) => {
  const { id } = socket.data.user;
  const first = !isOnline(id);
  socket.join(room(id));
  if (first) announce(id, true).catch(console.error);

  socket.on('typing', async (chatId) => {
    if (typeof chatId !== 'string' || !mongoose.isValidObjectId(chatId)) return;
    if (Date.now() - (socket.data.typedAt ?? 0) < 1000) return;
    socket.data.typedAt = Date.now();
    try {
      const chat = await Chat.findOne({ _id: chatId, 'people.id': id }, 'people');
      if (chat) io.to(room(other(chat, id).id)).emit('typing', { chatId });
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('disconnect', () => {
    if (!isOnline(id)) announce(id, false).catch(console.error);
  });
});

await start('chat', server, app, process.env.CHAT_PORT, db);
