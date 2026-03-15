import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { rotations, rotationItems } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

async function getRotation(id: string, userId: string) {
  const [r] = await db.select().from(rotations).where(and(eq(rotations.id, id), eq(rotations.userId, userId))).limit(1);
  return r;
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const r = await getRotation(params.id, session.user.id);
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const items = await db.select().from(rotationItems).where(eq(rotationItems.rotationId, params.id)).orderBy(rotationItems.orderIndex);
  return NextResponse.json({ success: true, rotation: { ...r, items } });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const r = await getRotation(params.id, session.user.id);
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { name, startTime, endTime, repeatMode, items = [] } = await req.json();

  await db.update(rotations).set({ name, startTime, endTime, repeatMode, updatedAt: new Date().toISOString() }).where(eq(rotations.id, params.id));
  await db.delete(rotationItems).where(eq(rotationItems.rotationId, params.id));

  for (const item of items) {
    await db.insert(rotationItems).values({ id: uuidv4(), rotationId: params.id, orderIndex: item.orderIndex || 0, videoId: item.videoId || null, playlistId: item.playlistId || null, title: item.title, description: item.description || '', privacy: item.privacy || 'unlisted', category: item.category || '22' });
  }

  const [updated] = await db.select({ id: rotations.id, name: rotations.name, status: rotations.status, startTime: rotations.startTime, endTime: rotations.endTime, repeatMode: rotations.repeatMode, createdAt: rotations.createdAt, itemCount: sql<number>`(SELECT COUNT(*) FROM rotation_items WHERE rotation_id = ${rotations.id})` }).from(rotations).where(eq(rotations.id, params.id)).limit(1);
  return NextResponse.json({ success: true, rotation: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const r = await getRotation(params.id, session.user.id);
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await db.delete(rotations).where(eq(rotations.id, params.id));
  return NextResponse.json({ success: true });
}
