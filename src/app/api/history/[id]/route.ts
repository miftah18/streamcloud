import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streamHistory } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [item] = await db.select().from(streamHistory).where(and(eq(streamHistory.id, params.id), eq(streamHistory.userId, session.user.id))).limit(1);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await db.delete(streamHistory).where(eq(streamHistory.id, params.id));
  return NextResponse.json({ success: true });
}
