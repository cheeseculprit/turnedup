// Checks that the MONGO_URI in .env works. Never prints the connection string.
// Usage: npm run check-db
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

const envFile = path.resolve(import.meta.dirname, '../.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const uri = process.env.MONGO_URI?.trim();

function fail(message) {
  console.error(`Not connected. ${message}`);
  process.exit(1);
}
function explain(err) {
  const text = `${err.name} ${err.code} ${err.message}`;
  if (/auth/i.test(text)) return 'The username or password is wrong. Use the database user from Atlas, not your Atlas login.';
  if (/ENOTFOUND|ENODATA/.test(text)) return 'That cluster address doesn’t exist. Copy the connection string from Atlas again. If your password has symbols like @ or /, make a new one with only letters and numbers.';
  if (/querySrv|ETIMEOUT|EREFUSED|ECONNREFUSED/.test(text)) return 'This network is blocking the lookup. Try another network, such as a phone hotspot.';
  if (/ServerSelection|timed out/i.test(text)) return 'Atlas didn’t answer. Check that Network Access allows 0.0.0.0/0 and the cluster isn’t paused.';
  if (/Parse|URI|escaped/i.test(text)) return 'The connection string isn’t written correctly. If the password has symbols, make a new one with only letters and numbers.';
  return `Unexpected problem (${err.name}).`;
}

if (!uri) fail('MONGO_URI in the .env file is empty. Paste your Atlas connection string after "MONGO_URI=" and save.');
if (/[<>]/.test(uri)) fail('Replace <password> with your real password, and remove the < and > signs.');
if (!/^mongodb(\+srv)?:\/\//.test(uri)) fail('The connection string should start with mongodb+srv://');

try {
  const db = await mongoose.createConnection(uri, { dbName: 'turnedup_check', serverSelectionTimeoutMS: 10000 }).asPromise();
  await db.collection('ping').insertOne({ at: new Date() });
  await db.collection('ping').drop();
  await db.close();
  console.log('Connected! The database can be read and written. You’re ready for the next step.');
} catch (err) {
  fail(explain(err));
}
