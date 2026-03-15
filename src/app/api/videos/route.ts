import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { videos, users } from '@/db/schema';
import { eq, and, sum, sql } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import formidable from 'formidable';

export const config = { api: { bodyParser: false } };

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId') || null;
  const type = searchParams.get('type'); // 'video' | 'audio' | null (all)

  let query = db.select().from(videos).where(eq(videos.userId, session.user.id));
  const rows = await query;

  let filtered = rows;
  if (folderId) filtered = filtered.filter(v => v.folderId === folderId);
  if (type === 'video') filtered = filtered.filter(v => !isAudio(v.filepath || ''));
  if (type === 'audio') filtered = filtered.filter(v => isAudio(v.filepath || ''));

  return NextResponse.json({ success: true, videos: filtered });
}

function isAudio(fp: string) {
  const p = fp.toLowerCase();
  return p.includes('/audio/') || p.endsWith('.m4a') || p.endsWith('.aac') || p.endsWith('.mp3');
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { videoId } = await req.json();
  const [video] = await db.select().from(videos).where(and(eq(videos.id, videoId), eq(videos.userId, session.user.id))).limit(1);
  if (!video) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // Delete physical file
  try {
    const fp = path.join(process.cwd(), 'public', video.filepath);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    if (video.thumbnailPath) {
      const tp = path.join(process.cwd(), 'public', video.thumbnailPath);
      if (fs.existsSync(tp)) fs.unlinkSync(tp);
    }
  } catch {}
  await db.delete(videos).where(eq(videos.id, videoId));
  return NextResponse.json({ success: true });
}
