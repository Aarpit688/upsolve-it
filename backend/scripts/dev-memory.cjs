/* Runs the API for local development on a throwaway in-memory MongoDB with
   one demo account. It never connects to a real database and never sends a
   real email: outgoing mail is printed in this terminal instead.

   Usage: npm run dev:memory -- <your Codeforces handle> */
const crypto = require('node:crypto');
const path = require('node:path');

// The API process loads this file again through NODE_OPTIONS (set below).
// There it does one thing: swap the mail transport for one that prints.
if (process.env.DEV_MEMORY_CHILD) {
  require('nodemailer').createTransport = () => ({
    sendMail: async (mail) => {
      console.log(
        `\n[email not sent] to ${mail.to}: ${mail.subject}\n${mail.text}\n`,
      );
      return {};
    },
  });
  return;
}

(async () => {
  const handle = process.argv[2];
  if (!handle) {
    console.error('Usage: npm run dev:memory -- <your Codeforces handle>');
    process.exit(1);
  }

  // The demo account is a real handle's public profile, so the pages that
  // read Codeforces have something to show.
  // If Codeforces does not answer, the account is still made, unrated.
  const info = await fetch(
    `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
  )
    .then((r) => r.json())
    .then((reply) => reply.result?.[0] ?? { handle })
    .catch(() => ({ handle }));

  const { MongoMemoryReplSet } = require('mongodb-memory-server');
  const mongoose = require('mongoose');
  const bcrypt = require('bcryptjs');

  // A replica set of one: the API uses transactions, which a lone mongod refuses.
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = mongo.getUri('upsolve_dev_memory');
  if (!/^mongodb:\/\/127\.0\.0\.1:/.test(uri))
    throw new Error('Not a local throwaway database.');

  const password = crypto.randomBytes(9).toString('base64url');
  const now = new Date();
  const db = await mongoose.createConnection(uri).asPromise();
  await db.collection('users').insertOne({
    username: info.handle,
    codeforcesHandle: info.handle,
    email: 'demo@example.com',
    emailVerified: true,
    password: await bcrypt.hash(password, 10),
    avatar: info.titlePhoto ?? '',
    rating: info.rating ?? 0,
    rank: info.rank ?? 'Unrated',
    maxRating: info.maxRating ?? 0,
    maxRank: info.maxRank ?? 'Unrated',
    role: process.env.DEMO_ROLE === 'admin' ? 'admin' : 'user',
    isVerified: true,
    atcoderVerified: false,
    locked: false,
    authVersion: 0,
    lastSyncTime: 0,
    weeklyReminder: false,
    publicProfile: false,
    displayName: '',
    bio: '',
    links: {},
    glyphAvatar: '',
    createdAt: now,
    updatedAt: now,
  });
  await db.close();

  const port = process.env.PORT ?? '5000';
  console.log(
    `\nDemo account (gone when this stops)\n  username: ${info.handle}\n  password: ${password}\n  API:      http://localhost:${port}/api\n`,
  );

  const secret = () => crypto.randomBytes(32).toString('hex');
  const api = require('node:child_process').spawn(
    process.execPath,
    [require.resolve('@nestjs/cli/bin/nest.js'), 'start', '--watch', '--preserveWatchOutput'],
    {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: {
        ...process.env,
        // Every name the API reads a database from, so a real one in .env is never used.
        MONGODB_URI_DEV: uri,
        MONGODB_URI_PROD: uri,
        MONGODB_URI: uri,
        MONGO_URL: uri,
        NODE_ENV: 'development',
        PORT: port,
        FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
        JWT_SECRET: secret(),
        JWT_REFRESH_SECRET: secret(),
        SMTP_EMAIL: 'dev@example.com',
        SMTP_PASSWORD: 'not-a-real-password',
        DEV_MEMORY_CHILD: '1',
        NODE_OPTIONS: `--require ${JSON.stringify(__filename)}`,
      },
    },
  );
  process.on('SIGINT', () => {}); // the API gets Ctrl+C too; wait for it
  api.on('exit', async (code) => {
    await mongo.stop();
    process.exit(code ?? 0);
  });
})().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
