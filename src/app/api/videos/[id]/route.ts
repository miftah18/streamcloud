import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { videos } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { title } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: 'Title required' }, { status: 400 });
  const [v] = await db.select().from(videos).where(and(eq(videos.id, params.id), eq(videos.userId, session.user.id))).limit(1);
  if (!v) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await db.update(videos).set({ title: title.trim(), updatedAt: new Date().toISOString() }).where(eq(videos.id, params.id));
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [v] = await db.select().from(videos).where(and(eq(videos.id, params.id), eq(videos.userId, session.user.id))).limit(1);
  if (!v) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const fp = path.join(process.cwd(), 'public', v.filepath);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    if (v.thumbnailPath) { const tp = path.join(process.cwd(), 'public', v.thumbnailPath); if (fs.existsSync(tp)) fs.unlinkSync(tp); }
  } catch {}
  await db.delete(videos).where(eq(videos.id, params.id));
  return NextResponse.json({ success: true });
}
