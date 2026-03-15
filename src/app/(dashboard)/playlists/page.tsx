import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { playlists, playlistVideos, playlistAudios, videos } from '@/db/schema';
import { eq, desc, count, sql } from 'drizzle-orm';
import { PlaylistsClient } from '@/components/playlists/playlists-client';

export default async function PlaylistsPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const uid = session.user.id;

  const allPlaylists = await db.select({
    id: playlists.id, name: playlists.name, description: playlists.description,
    isShuffle: playlists.isShuffle, createdAt: playlists.createdAt,
    videoCount: sql<number>`(SELECT COUNT(*) FROM playlist_videos WHERE playlist_id = ${playlists.id})`,
    audioCount: sql<number>`(SELECT COUNT(*) FROM playlist_audios WHERE playlist_id = ${playlists.id})`,
  }).from(playlists).where(eq(playlists.userId, uid)).orderBy(desc(playlists.createdAt));

  const allVideos = await db.select({ id: videos.id, title: videos.title, duration: videos.duration, thumbnailPath: videos.thumbnailPath, filepath: videos.filepath })
    .from(videos).where(eq(videos.userId, uid));

  return <PlaylistsClient initialPlaylists={allPlaylists} videos={allVideos} />;
}
