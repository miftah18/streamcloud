import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streams, videos, playlists } from '@/db/schema';
import { eq, sql, desc } from 'drizzle-orm';
import { StreamsClient } from '@/components/streams/streams-client';

export default async function StreamsPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const uid = session.user.id;

  const allStreams = await db.select().from(streams)
    .where(eq(streams.userId, uid))
    .orderBy(sql`CASE status WHEN 'live' THEN 1 WHEN 'scheduled' THEN 2 ELSE 3 END`, desc(streams.createdAt));

  const allVideos = await db.select({ id: videos.id, title: videos.title, duration: videos.duration, thumbnailPath: videos.thumbnailPath, filepath: videos.filepath })
    .from(videos).where(eq(videos.userId, uid));

  const allPlaylists = await db.select({ id: playlists.id, name: playlists.name })
    .from(playlists).where(eq(playlists.userId, uid));

  return <StreamsClient initialStreams={allStreams} videos={allVideos} playlists={allPlaylists} />;
}
