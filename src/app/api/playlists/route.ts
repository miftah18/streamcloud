import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { playlists, playlistVideos, playlistAudios } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const all = await db.select({
    id: playlists.id, name: playlists.name, description: playlists.description,
    isShuffle: playlists.isShuffle, createdAt: playlists.createdAt,
    videoCount: sql<number>`(SELECT COUNT(*) FROM playlist_videos WHERE playlist_id = ${playlists.id})`,
    audioCount: sql<number>`(SELECT COUNT(*) FROM playlist_audios WHERE playlist_id = ${playlists.id})`,
  }).from(playlists).where(eq(playlists.userId, session.user.id));
  return NextResponse.json({ success: true, playlists: all });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name, description, shuffle, videos: videoIds = [], audios: audioIds = [] } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 });

  const id = uuidv4();
  await db.insert(playlists).values({ id, name: name.trim(), description: description || null, isShuffle: !!shuffle, userId: session.user.id });

  for (let i = 0; i < videoIds.length; i++) {
    await db.insert(playlistVideos).values({ id: uuidv4(), playlistId: id, videoId: videoIds[i], position: i + 1 });
  }
  for (let i = 0; i < audioIds.length; i++) {
    await db.insert(playlistAudios).values({ id: uuidv4(), playlistId: id, audioId: audioIds[i], position: i + 1 });
  }

  const [playlist] = await db.select({
    id: playlists.id, name: playlists.name, description: playlists.description,
    isShuffle: playlists.isShuffle, createdAt: playlists.createdAt,
    videoCount: sql<number>`(SELECT COUNT(*) FROM playlist_videos WHERE playlist_id = ${playlists.id})`,
    audioCount: sql<number>`(SELECT COUNT(*) FROM playlist_audios WHERE playlist_id = ${playlists.id})`,
  }).from(playlists).where(eq(playlists.id, id)).limit(1);

  return NextResponse.json({ success: true, playlist });
}
