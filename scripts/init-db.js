#!/usr/bin/env node
/**
 * StreamFlow — database initialization script
 * Run: node scripts/init-db.js
 */
const path = require('path');
const fs = require('fs');

const dataDir = path.join(process.cwd(), 'data');
const uploadsBase = path.join(process.cwd(), 'public', 'uploads');
const subdirs = ['videos', 'thumbnails', 'audio', 'avatars', 'rotations'];

if (!fs.existsSync(dataDir)) { fs.mkdirSync(dataDir, { recursive: true }); console.log('✅ Created data/'); }
subdirs.forEach(d => {
  const p = path.join(uploadsBase, d);
  if (!fs.existsSync(p)) { fs.mkdirSync(p, { recursive: true }); console.log(`✅ Created public/uploads/${d}/`); }
});
console.log('📁 Directories ready. Run: npm run db:push && npm run db:seed');
