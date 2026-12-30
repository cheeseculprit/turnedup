# Turned Up

A lost and found site for a college. Anyone can browse. Sign in to post a lost or found
item and chat live with the person who has it.

Built with MongoDB, Express, React and Node, plus Socket.IO for chat.

## Run it

Needs Node 20.12 or newer. You don't need to install MongoDB.

    npm install
    npm run dev

Open http://localhost:5173. The first run downloads a local copy of MongoDB, which can take
several minutes. Data is kept in `data/`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs everything and reloads as you edit |
| `npm run dev:phone` | Same, and prints an address your phone can open on the same Wi-Fi |
| `npm run seed` | Adds sample students, posts and a chat (while the site is running) |
| `npm run check-db` | Checks that your `MONGO_URI` works |
| `npm test` | Tests the whole backend with a throwaway database |
| `npm run build` then `npm start` | Runs the finished site on http://localhost:4000 |

The sample accounts and their password are in `scripts/seed.js`. To start over with an empty
site, stop it and delete the `data` folder.

## How it fits together

    Browser (React)
        |  HTTP and WebSocket
    API gateway :4000 ........ the only public door, also serves the built site
        |-- Auth service :4001 ... accounts, sessions ............ database turnedup_auth
        |-- Items service :4002 .. posts, photos, search, matches . database turnedup_items
        |-- Chat service :4003 ... conversations, live messages ... database turnedup_chat

Each service has its own database and never reads another's data. In development each one is its
own process. `npm start` runs them inside one process to fit small hosts, but they still only
talk to each other over HTTP, so they can be split onto separate machines later. When a
chat starts, the chat service asks the items service about the post over HTTP. Sign-in is a
signed, http-only cookie that every service can check by itself.

    client/            React app
    services/gateway   services/auth   services/items   services/chat
    services/shared    code every service uses (auth check, errors, startup)
    scripts/run.js     starts everything
    tests/             end-to-end backend tests

## Settings

These live in `.env`, which is created on the first run.

- `MONGO_URI`: your own MongoDB or Atlas. Leave empty for the local one.
- `ALLOWED_EMAIL_DOMAIN`: for example `college.edu`, to only let that domain sign up.
- `COOKIE_SECURE`: set to `true` once the site is on https. Automatic on Render.
- `JWT_SECRET`: signs the session cookies. Keep it private.

## Put it online

You need three things: the code on GitHub, a MongoDB database online, and a host that runs a
Node server. Static hosts such as Netlify or GitHub Pages won't work on their own, because the
chat needs a server that stays on. These steps use MongoDB Atlas and Render; other Node hosts
are similar.

1. **Put the code on GitHub.** Create an empty repository, then in this folder:

       git init
       git add .
       git commit -m "Turned Up"
       git branch -M main
       git remote add origin YOUR_REPOSITORY_URL
       git push -u origin main

   `.gitignore` already leaves out `.env`, `data` and `node_modules`. Never upload `.env`.

2. **Create the database** at https://www.mongodb.com/atlas.
   - Create a cluster and choose **Free**.
   - Create a database user with a generated password (letters and numbers only).
   - Under network access, allow `0.0.0.0/0`, because the host's address can change. The
     password is what protects the database, so keep it long and private.
   - Choose Connect, then Drivers, and copy the connection string. Put the password into it.

3. **Create a Web Service** at https://render.com from your repository:

   | Setting | Value |
   | --- | --- |
   | Language | Node |
   | Build command | `npm install --include=dev && npm run build` |
   | Start command | `npm start` |
   | Compute plan | **Free** |

   Don't add a disk. Photos are stored in MongoDB.

4. **Add these environment variables** in Render:

   | Name | Value |
   | --- | --- |
   | `MONGO_URI` | your Atlas connection string |
   | `JWT_SECRET` | a long random text, see below |
   | `ALLOWED_EMAIL_DOMAIN` | your college's domain (optional) |

   To make a `JWT_SECRET`:

       node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

On the free plan the site sleeps after 15 quiet minutes and takes about a minute to wake. It
used about 150 MB of memory in a local test, and the free plan allows 512 MB. Free Atlas holds
512 MB of data, photos included.

Don't run `npm run seed` against the live site. It only accepts your own computer anyway.

## Before real students use it

- Email addresses aren't verified yet, so the domain setting alone doesn't prove who someone is.
- There is no password reset, and no admin or report button.
- Back up the database. Atlas's free plan doesn't include normal backups.
- Run one copy of the chat service. More than one needs a Socket.IO adapter such as Redis.
