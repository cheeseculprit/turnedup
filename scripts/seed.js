// Fills a running local site with sample students, posts and one conversation.
// Usage: npm run seed   (while "npm run dev" or "npm start" is running)
const BASE = process.env.SEED_URL || 'http://localhost:4000';
if (!['localhost', '127.0.0.1'].includes(new URL(BASE).hostname)) {
  console.error('Sample data is for local use only.');
  process.exit(1);
}

// These accounts are for trying the site on your own computer.
const PASSWORD = 'campus-demo-1';
const day = (ago) => {
  const d = new Date(Date.now() - ago * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const people = {
  maya: { name: 'Maya Iyer', email: 'maya@demo.test' },
  leo: { name: 'Leo Fernandes', email: 'leo@demo.test' },
  tara: { name: 'Tara Quinn', email: 'tara@demo.test' },
};
const posts = [
  ['tara', 'found', 'Grey scarf', 'clothing', 'Auditorium', 9, 'Left on a seat after the film club screening.', true],
  ['leo', 'lost', 'Casio scientific calculator', 'electronics', 'Exam Hall B', 6, 'fx-991, has a small star sticker on the back.'],
  ['maya', 'found', 'Reading glasses in a brown case', 'accessories', 'Library, 2nd floor', 5, 'On the long table by the windows. Tell me the brand and they’re yours.'],
  ['tara', 'lost', 'Organic Chemistry textbook', 'books', 'Science Block', 4, 'My name is inside the front cover. Lots of yellow highlighting.'],
  ['leo', 'found', 'Black folding umbrella', 'other', 'Main Gate bus stop', 3, 'Wooden handle. Dry and safe with me.'],
  ['maya', 'lost', 'Student ID card', 'cards', 'Cafeteria', 2, 'Probably dropped it near the counter at lunch. Blue lanyard.'],
  ['tara', 'found', 'Steel water bottle with stickers', 'bottles', 'Gym', 2, 'Picked up from the bench. Describe one of the stickers to claim it.'],
  ['leo', 'lost', 'Navy backpack', 'bags', 'Library, ground floor', 1, 'Has my notes and a charger inside. Small tear on the left strap.'],
  ['maya', 'lost', 'Wireless headphones, black', 'electronics', 'Library, 2nd floor', 1, 'Over-ear, in a soft pouch. Last had them while studying by the windows.'],
  ['tara', 'found', 'Black headphones', 'electronics', 'Library, 2nd floor', 0, 'Found on a chair this evening. Tell me what they were kept in.'],
  ['leo', 'found', 'Set of three keys', 'keys', 'Basketball court', 0, 'On a ring with a keychain. Tell me what the keychain looks like.'],
];

try {
  await fetch(`${BASE}/api/items/stats`);
} catch {
  console.error(`The site isn't running at ${BASE}. Start it with "npm run dev" first.`);
  process.exit(1);
}

const cookies = {};
async function call(who, method, path, body, form) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(cookies[who] && { cookie: cookies[who] }), ...(!form && { 'Content-Type': 'application/json' }) },
    body: form ?? (body && JSON.stringify(body)),
  });
  const set = res.headers.get('set-cookie');
  if (set) cookies[who] = set.split(';')[0];
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

try {
  for (const [who, person] of Object.entries(people)) {
    await call(who, 'POST', '/api/auth/register', { ...person, password: PASSWORD });
  }
} catch (err) {
  if (err.status !== 409) throw err;
  console.log('The sample data is already there.');
  process.exit(0);
}

const ids = {};
for (const [who, type, title, category, location, ago, description, returned] of posts) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ type, title, category, location, description, date: day(ago) })) form.set(k, v);
  const { item } = await call(who, 'POST', '/api/items', null, form);
  ids[title] = item.id;
  if (returned) await call(who, 'PATCH', `/api/items/${item.id}/status`, { status: 'returned' });
}
const { chat } = await call('maya', 'POST', '/api/chats', { itemId: ids['Black headphones'] });
const say = (who, text) => call(who, 'POST', `/api/chats/${chat.id}/messages`, { text });
await say('maya', 'Hi! I think these are mine. I left them on the 2nd floor yesterday.');
await say('tara', 'Hey! What were they kept in?');
await say('maya', 'A soft grey pouch with a drawstring.');
await say('tara', 'That’s them. I’m at the library desk until 5 if you want to pick them up.');

console.log(`Added ${posts.length} posts and a conversation.`);
console.log(`Sign in as ${Object.values(people).map((p) => p.email).join(', ')}. The password is in scripts/seed.js.`);
