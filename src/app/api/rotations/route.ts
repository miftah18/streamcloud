import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { rotations, rotationItems } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const all = await db.select({
    id: rotations.id, name: rotations.name, status: rotations.status,
    startTime: rotations.startTime, endTime: rotations.endTime,
    repeatMode: rotations.repeatMode, createdAt: rotations.createdAt,
    itemCount: sql<number>`(SELECT COUNT(*) FROM rotation_items WHERE rotation_id = ${rotations.id})`,
  }).from(rotations).where(eq(rotations.userId, session.user.id));
  return NextResponse.json({ success: true, rotations: all });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name, startTime, endTime, repeatMode, items = [], youtubeChannelId } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 });
  if (!startTime || !endTime) return NextResponse.json({ error: 'Times required' }, { status: 400 });

  const id = uuidv4();
  await db.insert(rotations).values({ id, name: name.trim(), startTime, endTime, repeatMode: repeatMode || 'daily', userId: session.user.id, youtubeChannelId: youtubeChannelId || null });

  for (const item of items) {
    await db.insert(rotationItems).values({
      id: uuidv4(), rotationId: id, orderIndex: item.orderIndex || 0,
      videoId: item.videoId || null, playlistId: item.playlistId || null,
      title: item.title, description: item.description || '',
      privacy: item.privacy || 'unlisted', category: item.category || '22',
    });
  }

  const [rotation] = await db.select({
    id: rotations.id, name: rotations.name, status: rotations.status,
    startTime: rotations.startTime, endTime: rotations.endTime,
    repeatMode: rotations.repeatMode, createdAt: rotations.createdAt,
    itemCount: sql<number>`(SELECT COUNT(*) FROM rotation_items WHERE rotation_id = ${rotations.id})`,
  }).from(rotations).where(eq(rotations.id, id)).limit(1);

  return NextResponse.json({ success: true, rotation });
}
