// Runs the whole backend on spare ports with a throwaway database.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';

const BASE = 'http://127.0.0.1:4100';
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'turnedup-test-'));
const today = new Date().toISOString().slice(0, 10);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let site;

before(async () => {
  site = fork(path.resolve(import.meta.dirname, '../scripts/run.js'), ['start'], {
    env: {
      ...process.env, DATA_DIR, PORT: '4100', AUTH_PORT: '4101', ITEMS_PORT: '4102', CHAT_PORT: '4103',
      GATEWAY_HOST: '127.0.0.1', MONGO_URI: '', ALLOWED_EMAIL_DOMAIN: '', JWT_SECRET: 'test-only-secret',
    },
  });
  await new Promise((resolve, reject) => {
    site.once('message', resolve);
    site.once('exit', (code) => reject(new Error(`backend exited with ${code}`)));
  });
}, { timeout: 100000 });

after(async () => {
  const gone = new Promise((r) => site.once('exit', r));
  site.disconnect(); // the runner shuts everything down cleanly
  await gone;
  fs.rmSync(DATA_DIR, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

async function person(name) {
  let cookie = '';
  const call = async (method, url, body) => {
    const form = body instanceof FormData;
    const res = await fetch(BASE + url, {
      method, body: form ? body : body && JSON.stringify(body),
      headers: { cookie, ...(!form && { 'Content-Type': 'application/json' }) },
    });
    if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return { status: res.status, ...(await res.json()) };
  };
  if (name) {
    const { status, user } = await call('POST', '/api/auth/register', { name, email: `${name}@Test.dev`, password: 'long-enough' });
    assert.equal(status, 201);
    call.user = user;
    call.cookie = cookie;
  }
  return call;
}
const itemForm = (fields = {}, file) => {
  const form = new FormData();
  const all = { type: 'lost', title: 'Blue backpack', category: 'bags', location: 'Library', date: today, ...fields };
  for (const [k, v] of Object.entries(all)) form.set(k, v);
  if (file) form.set('image', new Blob([file], { type: 'image/png' }), 'photo.png');
  return form;
};
const next = (socket, event) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`no "${event}" event`)), 5000);
  socket.once(event, (data) => { clearTimeout(timer); resolve(data); });
});

test('accounts', async () => {
  const guest = await person();
  assert.equal((await guest('GET', '/api/auth/me')).status, 401);
  const bad = await guest('POST', '/api/auth/register', { name: 'x', email: 'nope', password: '123' });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.fields), ['name', 'email', 'password']);

  const ann = await person('ann');
  assert.equal((await ann('GET', '/api/auth/me')).user.email, 'ann@test.dev');
  assert.equal((await guest('POST', '/api/auth/register', { name: 'ann', email: 'ANN@test.dev', password: 'long-enough' })).status, 409);
  assert.equal((await guest('POST', '/api/auth/login', { email: 'ann@test.dev', password: 'wrong' })).status, 401);
  assert.equal((await guest('POST', '/api/auth/login', { email: { $ne: '' }, password: 'x' })).status, 400);
  assert.equal((await guest('POST', '/api/auth/login', { email: 'ann@test.dev', password: 'long-enough' })).status, 200);

  const photo = 'data:image/jpeg;base64,/9j/4AAQ';
  assert.equal((await guest('PUT', '/api/auth/photo', { photo: 'data:text/html;base64,PGI+' })).status, 400);
  assert.equal((await (await person())('PUT', '/api/auth/photo', { photo })).status, 401);
  assert.equal((await ann('PUT', '/api/auth/photo', { photo })).user.photo, photo);
  const me = (await ann('GET', '/api/auth/me')).user;
  assert.equal(me.photo, photo);
  assert.deepEqual((await guest('GET', `/api/auth/people/${me.id}`)).person, { id: me.id, name: me.name });
  assert.equal((await guest('GET', '/api/auth/people/000000000000000000000000')).status, 404);
  const face = await fetch(`${BASE}/api/auth/photo/${me.id}`);
  assert.equal(face.headers.get('content-type'), 'image/jpeg');
  assert.equal(Buffer.from(await face.arrayBuffer()).toString('base64'), photo.split(',')[1]);
  assert.equal((await guest('GET', '/api/auth/photo/000000000000000000000000')).status, 404);
  assert.equal((await guest('GET', '/api/auth/photo/nonsense')).status, 404);
  await ann('POST', '/api/auth/logout');
  assert.equal((await ann('GET', '/api/auth/me')).status, 401);
});

test('posting, searching, editing and matching items', async () => {
  const guest = await person();
  const [bea, cal] = [await person('bea'), await person('cal')];
  assert.equal((await guest('POST', '/api/items', itemForm())).status, 401);
  assert.equal((await bea('POST', '/api/items', itemForm({ date: '2999-01-01' }))).fields.date !== undefined, true);
  assert.equal((await bea('POST', '/api/items', itemForm({}, Buffer.from('<script>')))).status, 400);

  const { item, status } = await bea('POST', '/api/items', itemForm({ ownerId: 'forged' }, PNG));
  assert.equal(status, 201);
  assert.equal(item.ownerId, bea.user.id);
  assert.deepEqual((await guest('GET', `/api/items/by/${bea.user.id}`)).items.map((i) => i.id), [item.id]);
  const photo = await fetch(BASE + item.image);
  assert.equal(photo.headers.get('content-type'), 'image/png');

  assert.equal((await guest('GET', '/api/items?q=BACK library&type=lost&category=bags')).total, 1);
  assert.equal((await guest('GET', '/api/items?q=(.*')).total, 0);
  assert.equal((await guest('GET', '/api/items?type=nonsense')).status, 400);

  const found = (await cal('POST', '/api/items', itemForm({ type: 'found', title: 'Backpack, blue' }))).item;
  assert.deepEqual((await guest('GET', `/api/items/${item.id}/matches`)).items.map((i) => i.id), [found.id]);

  assert.equal((await cal('PUT', `/api/items/${item.id}`, itemForm())).status, 403);
  assert.equal((await cal('DELETE', `/api/items/${item.id}`)).status, 403);
  const edited = await bea('PUT', `/api/items/${item.id}`, itemForm({ title: 'Navy backpack', removeImage: 'true' }));
  assert.equal(edited.item.title, 'Navy backpack');
  assert.equal(edited.item.image, undefined);
  assert.equal((await fetch(BASE + item.image)).status, 404);

  await bea('PATCH', `/api/items/${item.id}/status`, { status: 'returned' });
  assert.equal((await guest('GET', '/api/items?type=lost')).total, 0);
  assert.equal((await guest('GET', '/api/items?status=returned')).total, 1);
  const closed = await guest('GET', '/api/items/stats');
  assert.deepEqual([closed.returned, closed.recovered], item.type === 'found' ? [1, 0] : [0, 1]);
  assert.equal((await cal('POST', '/api/chats', { itemId: item.id })).status, 409);
  assert.equal((await bea('DELETE', `/api/items/${item.id}`)).status, 200);
  assert.equal((await guest('GET', `/api/items/${item.id}`)).status, 404);
});

test('chat is live and private', async () => {
  const [dan, eve, fay] = [await person('dan'), await person('eve'), await person('fay')];
  const { item } = await dan('POST', '/api/items', itemForm({ type: 'found', title: 'Umbrella', category: 'other' }));
  assert.equal((await dan('POST', '/api/chats', { itemId: item.id })).status, 400);
  const { chat } = await eve('POST', '/api/chats', { itemId: item.id });
  assert.equal((await eve('POST', '/api/chats', { itemId: item.id })).chat.id, chat.id);
  assert.equal((await dan('GET', '/api/chats')).chats.length, 0); // empty chats stay hidden

  const connect = (p) => io(BASE, { transports: ['websocket'], extraHeaders: { cookie: p.cookie }, reconnection: false });
  const [danLive, eveLive, fayLive, guestLive] = [connect(dan), connect(eve), connect(fay), connect({ cookie: '' })];
  try {
    await Promise.all([next(danLive, 'connect'), next(eveLive, 'connect'), next(fayLive, 'connect'), next(guestLive, 'connect_error')]);
    let leaked = false;
    fayLive.onAny(() => { leaked = true; });

    const arriving = next(danLive, 'message');
    assert.equal((await eve('POST', `/api/chats/${chat.id}/messages`, { text: '  Is it red? ' })).status, 201);
    assert.equal((await arriving).text, 'Is it red?');
    const typing = next(danLive, 'typing');
    eveLive.emit('typing', chat.id);
    assert.equal((await typing).chatId, chat.id);

    const [listed] = (await dan('GET', '/api/chats')).chats;
    assert.equal(listed.unread, 1);
    assert.equal(listed.other.name, 'eve');
    assert.equal(listed.other.online, true);
    const seen = next(eveLive, 'read');
    await dan('POST', `/api/chats/${chat.id}/read`);
    assert.equal((await seen).chatId, chat.id);
    assert.equal((await dan('GET', '/api/chats')).chats[0].unread, 0);

    for (const [method, url, body] of [
      ['GET', '', undefined], ['GET', '/messages', undefined], ['POST', '/messages', { text: 'hi' }], ['POST', '/read', undefined],
    ]) assert.equal((await fay(method, `/api/chats/${chat.id}${url}`, body)).status, 404);
    fayLive.emit('typing', chat.id);
    const gone = next(danLive, 'presence');
    eveLive.close();
    assert.deepEqual(await gone, { userId: eve.user.id, online: false });
    assert.equal(leaked, false);
  } finally {
    for (const s of [danLive, eveLive, fayLive, guestLive]) s.close();
  }

  for (let i = 0; i < 39; i++) await eve('POST', `/api/chats/${chat.id}/messages`, { text: `m${i}` });
  assert.equal((await eve('POST', `/api/chats/${chat.id}/messages`, { text: 'too many' })).status, 429);
  await dan('POST', `/api/chats/${chat.id}/messages`, { text: 'last' });
  const page = await dan('GET', `/api/chats/${chat.id}/messages`);
  assert.equal(page.messages.length, 40);
  assert.equal(page.hasMore, true);
  const older = await dan('GET', `/api/chats/${chat.id}/messages?before=${page.messages[0].id}`);
  assert.deepEqual([older.messages.length, older.hasMore, older.messages[0].text], [1, false, 'Is it red?']);
});
