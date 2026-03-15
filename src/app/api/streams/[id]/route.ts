import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streams, videos } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { detectPlatform } from '@/lib/utils';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [stream] = await db.select().from(streams).where(and(eq(streams.id, params.id), eq(streams.userId, session.user.id))).limit(1);
  if (!stream) return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
  return NextResponse.json({ success: true, stream });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [stream] = await db.select().from(streams).where(and(eq(streams.id, params.id), eq(streams.userId, session.user.id))).limit(1);
  if (!stream) return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
  if (stream.status === 'live') return NextResponse.json({ error: 'Cannot edit a live stream' }, { status: 400 });

  const body = await req.json();
  const updates: Partial<typeof stream> = {};

  if (body.title) updates.title = body.title;
  if (body.videoId !== undefined) updates.videoId = body.videoId || null;
  if (body.rtmpUrl) {
    updates.rtmpUrl = body.rtmpUrl;
    const { platform } = detectPlatform(body.rtmpUrl);
    updates.platform = platform;
  }
  if (body.streamKey) updates.streamKey = body.streamKey;
  if (body.bitrate) updates.bitrate = parseInt(body.bitrate);
  if (body.resolution) updates.resolution = body.resolution;
  if (body.fps) updates.fps = parseInt(body.fps);
  if (body.orientation) updates.orientation = body.orientation;
  if (body.loopVideo !== undefined) updates.loopVideo = body.loopVideo;
  if (body.scheduleStartTime !== undefined) {
    updates.scheduleTime = body.scheduleStartTime ? new Date(body.scheduleStartTime).toISOString() : null;
    updates.status = body.scheduleStartTime ? 'scheduled' : 'offline';
  }
  if (body.scheduleEndTime !== undefined) updates.endTime = body.scheduleEndTime ? new Date(body.scheduleEndTime).toISOString() : null;
  updates.updatedAt = new Date().toISOString();

  await db.update(streams).set(updates as any).where(eq(streams.id, params.id));
  const [updated] = await db.select().from(streams).where(eq(streams.id, params.id)).limit(1);
  return NextResponse.json({ success: true, stream: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [stream] = await db.select().from(streams).where(and(eq(streams.id, params.id), eq(streams.userId, session.user.id))).limit(1);
  if (!stream) return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
  if (stream.status === 'live') {
    const { stopStream } = await import('@/services/streaming');
    await stopStream(params.id);
  }
  await db.delete(streams).where(eq(streams.id, params.id));
  return NextResponse.json({ success: true });
}
