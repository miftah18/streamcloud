# StreamFlow SaaS — Next.js 14 + Drizzle ORM

A production-ready multi-user live streaming management platform built with Next.js 14 App Router, Drizzle ORM (SQLite), NextAuth, and Tailwind CSS.

## ✨ Features

- **Multi-user SaaS** — Admin/member roles, account activation, disk limits per user
- **Live Streaming** — Start/stop RTMP streams via FFmpeg with real-time logs
- **Video Gallery** — Upload videos/audio, organize in folders, chunked upload support
- **Playlists** — Create ordered/shuffled playlists of videos and audio
- **Stream Rotations** — Automated scheduled stream cycles (daily/weekly/once)
- **Stream History** — Full audit trail of all past streams
- **YouTube API** — OAuth2 integration for YouTube Live broadcasts
- **Cloud Imports** — Import from Google Drive (extendable to Dropbox/MEGA)
- **Dark Pro UI** — Modern, elegant, fully responsive design

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.local .env.local
# Edit .env.local with your values:
# NEXTAUTH_SECRET=<random 32+ char string>
# ENCRYPTION_KEY=<random 32 char string>
```

Generate a secure secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Initialize the database
```bash
npm run db:push
npm run db:seed
```

### 4. Create upload directories
```bash
mkdir -p public/uploads/{videos,thumbnails,audio,avatars,rotations}
```

### 5. Run development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Default admin credentials:** `admin` / `Admin@123`

---

## 📦 Production Deployment

### Build
```bash
npm run build
npm run start
```

### With Docker
```dockerfile
FROM node:20-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
RUN npm run db:push
EXPOSE 3000
CMD ["npm", "start"]
```

### Reverse proxy (Nginx)
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    client_max_body_size 50G;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 3600s;
    }
}
```

---

## 📁 Project Structure

```
src/
├── app/
│   ├── (auth)/          # login, signup pages
│   ├── (dashboard)/     # protected dashboard pages
│   │   ├── dashboard/
│   │   ├── streams/
│   │   ├── gallery/
│   │   ├── playlists/
│   │   ├── rotations/
│   │   ├── history/
│   │   ├── settings/
│   │   └── users/       # admin only
│   ├── api/             # REST API routes
│   └── auth/            # YouTube OAuth
├── components/          # React components by feature
├── db/
│   ├── schema/          # Drizzle schema definitions
│   ├── index.ts         # Database client (better-sqlite3)
│   └── seed.ts          # Initial data seeder
├── lib/
│   ├── auth.ts          # NextAuth config
│   ├── encryption.ts    # AES encryption for secrets
│   └── utils.ts         # Shared utilities
├── services/
│   └── streaming.ts     # FFmpeg process manager
└── middleware.ts        # Auth + role protection
```

---

## 🔧 Environment Variables

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | SQLite file path | Yes |
| `NEXTAUTH_URL` | Full app URL | Yes |
| `NEXTAUTH_SECRET` | JWT signing secret (32+ chars) | Yes |
| `ENCRYPTION_KEY` | AES key for secrets (32 chars) | Yes |
| `NEXT_PUBLIC_APP_URL` | Public URL for OAuth redirects | Yes |

---

## 🎯 Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** SQLite via Drizzle ORM + better-sqlite3
- **Auth:** NextAuth.js v4 (JWT + Credentials)
- **Streaming:** FFmpeg via fluent-ffmpeg
- **UI:** Tailwind CSS + Radix UI primitives + Tabler Icons
- **YouTube:** googleapis OAuth2
- **Notifications:** Sonner toast

---

## 🔐 Security

- Passwords hashed with bcrypt (10 rounds)
- JWT sessions with 24h expiry
- YouTube/API secrets encrypted with AES-256
- Role-based access control (admin/member)
- Rate limiting on auth endpoints (middleware)
- Input validation on all API routes

---

## 📝 License

MIT — See LICENSE for details.
# streamcloud
# streamcloud
