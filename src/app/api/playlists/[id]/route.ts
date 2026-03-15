import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { playlists, playlistVideos, playlistAudios } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [pl] = await db.select().from(playlists).where(and(eq(playlists.id, params.id), eq(playlists.userId, session.user.id))).limit(1);
  if (!pl) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const pvs = await db.select().from(playlistVideos).where(eq(playlistVideos.playlistId, params.id)).orderBy(playlistVideos.position);
  const pas = await db.select().from(playlistAudios).where(eq(playlistAudios.playlistId, params.id)).orderBy(playlistAudios.position);
  return NextResponse.json({ success: true, playlist: { ...pl, videos: pvs, audios: pas } });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [pl] = await db.select().from(playlists).where(and(eq(playlists.id, params.id), eq(playlists.userId, session.user.id))).limit(1);
  if (!pl) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { name, description, shuffle, videos: videoIds = [], audios: audioIds = [] } = await req.json();

  await db.update(playlists).set({ name: name?.trim() || pl.name, description: description ?? pl.description, isShuffle: shuffle ?? pl.isShuffle, updatedAt: new Date().toISOString() }).where(eq(playlists.id, params.id));
  await db.delete(playlistVideos).where(eq(playlistVideos.playlistId, params.id));
  await db.delete(playlistAudios).where(eq(playlistAudios.playlistId, params.id));

  for (let i = 0; i < videoIds.length; i++) {
    await db.insert(playlistVideos).values({ id: uuidv4(), playlistId: params.id, videoId: videoIds[i], position: i + 1 });
  }
  for (let i = 0; i < audioIds.length; i++) {
    await db.insert(playlistAudios).values({ id: uuidv4(), playlistId: params.id, audioId: audioIds[i], position: i + 1 });
  }

  const [updated] = await db.select({
    id: playlists.id, name: playlists.name, description: playlists.description,
    isShuffle: playlists.isShuffle, createdAt: playlists.createdAt,
    videoCount: sql<number>`(SELECT COUNT(*) FROM playlist_videos WHERE playlist_id = ${playlists.id})`,
    audioCount: sql<number>`(SELECT COUNT(*) FROM playlist_audios WHERE playlist_id = ${playlists.id})`,
  }).from(playlists).where(eq(playlists.id, params.id)).limit(1);

  return NextResponse.json({ success: true, playlist: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [pl] = await db.select().from(playlists).where(and(eq(playlists.id, params.id), eq(playlists.userId, session.user.id))).limit(1);
  if (!pl) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await db.delete(playlists).where(eq(playlists.id, params.id));
  return NextResponse.json({ success: true });
}
