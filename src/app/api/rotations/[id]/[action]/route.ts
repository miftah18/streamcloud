import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { rotations } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(req: NextRequest, { params }: { params: { id: string; action: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [rotation] = await db.select().from(rotations).where(and(eq(rotations.id, params.id), eq(rotations.userId, session.user.id))).limit(1);
  if (!rotation) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const statusMap: Record<string, string> = { activate: 'active', pause: 'paused', stop: 'inactive' };
  const newStatus = statusMap[params.action];
  if (!newStatus) return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  await db.update(rotations).set({ status: newStatus, updatedAt: new Date().toISOString() }).where(eq(rotations.id, params.id));
  return NextResponse.json({ success: true, status: newStatus });
}
