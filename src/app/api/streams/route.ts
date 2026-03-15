import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streams, videos, playlists, youtubeChannels } from '@/db/schema';
import { eq, and, like, desc, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { detectPlatform } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get('filter');
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = (page - 1) * limit;

  try {
    // Build base query joining video and youtube channel
    let query = db
      .select({
        stream: streams,
        videoTitle: videos.title,
        videoFilepath: videos.filepath,
        videoThumbnail: videos.thumbnailPath,
        videoDuration: videos.duration,
        channelName: youtubeChannels.channelName,
        channelThumbnail: youtubeChannels.channelThumbnail,
      })
      .from(streams)
      .leftJoin(videos, eq(streams.videoId, videos.id))
      .leftJoin(youtubeChannels, eq(streams.youtubeChannelId, youtubeChannels.id))
      .where(eq(streams.userId, session.user.id))
      .orderBy(
        sql`CASE ${streams.status} WHEN 'live' THEN 1 WHEN 'scheduled' THEN 2 ELSE 3 END`,
        desc(streams.createdAt)
      )
      .limit(limit)
      .offset(offset);

    const rows = await query;
    const result = rows.map(r => ({ ...r.stream, videoTitle: r.videoTitle, videoFilepath: r.videoFilepath, videoThumbnail: r.videoThumbnail, videoDuration: r.videoDuration, channelName: r.channelName, channelThumbnail: r.channelThumbnail }));

    const filtered = filter ? result.filter(s => s.status === filter) : result;
    const searched = search ? filtered.filter(s => s.title.toLowerCase().includes(search.toLowerCase())) : filtered;

    return NextResponse.json({ success: true, streams: searched, total: searched.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { title, rtmpUrl, streamKey, videoId, bitrate, resolution, fps, orientation, loopVideo, scheduleStartTime, scheduleEndTime, useAdvancedSettings } = body;

    if (!title?.trim()) return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    if (!rtmpUrl?.trim()) return NextResponse.json({ error: 'RTMP URL is required' }, { status: 400 });
    if (!streamKey?.trim()) return NextResponse.json({ error: 'Stream key is required' }, { status: 400 });

    const { platform } = detectPlatform(rtmpUrl);

    const id = uuidv4();
    const now = new Date().toISOString();
    let status = 'offline';
    let scheduleTime = null;
    let endTime = null;

    if (scheduleStartTime) {
      scheduleTime = new Date(scheduleStartTime).toISOString();
      status = 'scheduled';
    }
    if (scheduleEndTime) endTime = new Date(scheduleEndTime).toISOString();

    await db.insert(streams).values({
      id, title: title.trim(), videoId: videoId || null,
      rtmpUrl, streamKey, platform,
      bitrate: parseInt(bitrate) || 2500,
      resolution: resolution || '1280x720',
      fps: parseInt(fps) || 30,
      orientation: orientation || 'horizontal',
      loopVideo: loopVideo !== false,
      useAdvancedSettings: !!useAdvancedSettings,
      scheduleTime, endTime, status,
      statusUpdatedAt: now, userId: session.user.id,
    });

    const [created] = await db.select().from(streams).where(eq(streams.id, id)).limit(1);
    return NextResponse.json({ success: true, stream: created });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
