import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streams } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [stream] = await db.select().from(streams).where(and(eq(streams.id, params.id), eq(streams.userId, session.user.id))).limit(1);
  if (!stream) return NextResponse.json({ error: 'Stream not found' }, { status: 404 });

  const { status } = await req.json();

  if (status === 'live') {
    if (stream.status === 'live') return NextResponse.json({ error: 'Already live' }, { status: 400 });
    if (!stream.videoId) return NextResponse.json({ error: 'No video attached' }, { status: 400 });
    const { startStream, isStarting } = await import('@/services/streaming');
    if (isStarting(params.id)) return NextResponse.json({ error: 'Stream is already starting' }, { status: 409 });
    const result = await startStream(params.id);
    if (!result.success) return NextResponse.json({ error: result.error }, { status: 500 });
    const [updated] = await db.select().from(streams).where(eq(streams.id, params.id)).limit(1);
    return NextResponse.json({ success: true, stream: updated });
  }

  if (status === 'offline') {
    if (stream.status === 'live') {
      const { stopStream } = await import('@/services/streaming');
      await stopStream(params.id);
    } else {
      await db.update(streams).set({ status: 'offline', scheduleTime: null, endTime: null, statusUpdatedAt: new Date().toISOString() }).where(eq(streams.id, params.id));
    }
    const [updated] = await db.select().from(streams).where(eq(streams.id, params.id)).limit(1);
    return NextResponse.json({ success: true, stream: updated });
  }

  return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
}
