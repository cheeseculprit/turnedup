// API gateway: the only door to the services. Also serves the built website.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { listen } from '@turnedup/shared';

const { AUTH_URL, ITEMS_URL, CHAT_URL, GATEWAY_PORT, GATEWAY_HOST } = process.env;
const DIST = path.resolve(import.meta.dirname, '../../client/dist');

const app = express();
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: { 'img-src': ["'self'", 'data:', 'blob:'], 'upgrade-insecure-requests': null },
  },
}));

const proxy = (target, pathFilter) => createProxyMiddleware({
  target, pathFilter, xfwd: true,
  on: {
    error: (_err, _req, res) => {
      if (!res.writeHead) return res.destroy(); // a websocket
      if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'This part of the site is restarting. Try again in a moment.' }));
    },
  },
});
const chat = proxy(CHAT_URL, ['/api/chats', '/socket.io']);

app.use(proxy(AUTH_URL, '/api/auth'));
app.use(proxy(ITEMS_URL, ['/api/items', '/uploads']));
app.use(chat);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

const server = http.createServer(app);
server.on('upgrade', (req, socket, head) => {
  if (req.url.startsWith('/socket.io')) chat.upgrade(req, socket, head);
  else socket.destroy();
});
await listen('gateway', server, GATEWAY_PORT, GATEWAY_HOST);
