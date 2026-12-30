// Starts everything with one command.
// dev:   each service in its own process, restarted when its code changes, plus Vite.
// start: all services in one process, which needs far less memory. They still only talk
//        to each other over HTTP, so they can be split onto separate machines later.
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const dev = process.argv[2] !== 'start';
const envFile = path.join(ROOT, '.env');

if (process.env.RENDER) {
  // On Render the settings come from its dashboard. Fail loudly instead of losing data.
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    console.error(`Add ${missing.join(' and ')} under Environment in the Render dashboard.`);
    process.exit(1);
  }
  process.env.COOKIE_SECURE ||= 'true';
} else if (!fs.existsSync(envFile)) {
  const example = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  fs.writeFileSync(envFile, example.replace('JWT_SECRET=', `JWT_SECRET=${randomBytes(48).toString('hex')}`));
}
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
env.DATA_DIR ||= path.join(ROOT, 'data');
// Hosting providers set PORT for the public site. In dev that is Vite's job, so it's ignored.
env.GATEWAY_PORT ||= (!dev && env.PORT) || '4000';
env.AUTH_PORT ||= '4001';
env.ITEMS_PORT ||= '4002';
env.CHAT_PORT ||= '4003';
env.AUTH_URL ||= `http://127.0.0.1:${env.AUTH_PORT}`;
env.ITEMS_URL ||= `http://127.0.0.1:${env.ITEMS_PORT}`;
env.CHAT_URL ||= `http://127.0.0.1:${env.CHAT_PORT}`;
env.GATEWAY_HOST ||= dev ? '127.0.0.1' : '0.0.0.0';

let mongo;
let vite;
let stopping = false;
let booted = false;
const children = new Map();

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children.values()) child.kill();
  await vite?.close().catch(() => {});
  await mongo?.stop({ doCleanup: false }).catch(() => {});
  process.exit(code);
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
if (process.send) process.on('disconnect', () => stop());

function launch(name) {
  return new Promise((resolve) => {
    const child = fork(path.join(ROOT, 'services', name, 'index.js'), { env: { ...env, SERVICE_CHILD: '1' } });
    children.set(name, child);
    child.on('message', (m) => m === 'ready' && resolve());
    child.on('exit', (code) => {
      if (stopping || child.restarting) return;
      console.error(`The ${name} service stopped (code ${code}).`);
      // In dev, wait for the next file save to try again.
      if (!booted) stop(1);
    });
  });
}

function watch() {
  const timers = {};
  fs.watch(path.join(ROOT, 'services'), { recursive: true }, (_event, file) => {
    if (!file?.endsWith('.js') || file.includes('node_modules')) return;
    const changed = file.split(path.sep)[0];
    for (const name of changed === 'shared' ? [...children.keys()] : [changed]) {
      if (!children.has(name)) continue;
      clearTimeout(timers[name]);
      timers[name] = setTimeout(() => {
        const old = children.get(name);
        const again = () => { console.log(`Restarting ${name}`); launch(name); };
        old.restarting = true;
        if (old.exitCode !== null) return again();
        old.once('exit', again);
        old.kill();
      }, 200);
    }
  });
}

try {
  if (!env.MONGO_URI) {
    console.log('Starting local MongoDB (the first run downloads it, which can take a few minutes)');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(env.DATA_DIR, 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    mongo = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', launchTimeout: 60000 },
    });
    env.MONGO_URI = mongo.getUri();
  }
  const run = dev ? launch : (name) => import(`../services/${name}/index.js`);
  await Promise.all(['auth', 'items', 'chat'].map(run));
  await run('gateway');

  if (dev) {
    watch();
    const { createServer } = await import('vite');
    vite = await createServer({
      root: path.join(ROOT, 'client'),
      server: { host: process.argv.includes('--host') },
    });
    await vite.listen();
    console.log('\nTurned Up is running:');
    vite.printUrls();
  } else {
    console.log(`\nTurned Up is running at http://localhost:${env.GATEWAY_PORT}`);
  }
  booted = true;
  process.send?.('ready');
} catch (err) {
  console.error(err);
  stop(1);
}
