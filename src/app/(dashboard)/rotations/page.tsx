import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { rotations, rotationItems, videos, playlists, youtubeChannels } from '@/db/schema';
import { eq, desc, sql } from 'drizzle-orm';
import { RotationsClient } from '@/components/rotations/rotations-client';

export default async function RotationsPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const uid = session.user.id;

  const allRotations = await db.select({
    id: rotations.id, name: rotations.name, status: rotations.status,
    startTime: rotations.startTime, endTime: rotations.endTime,
    repeatMode: rotations.repeatMode, createdAt: rotations.createdAt,
    itemCount: sql<number>`(SELECT COUNT(*) FROM rotation_items WHERE rotation_id = ${rotations.id})`,
  }).from(rotations).where(eq(rotations.userId, uid)).orderBy(desc(rotations.createdAt));

  const allVideos = await db.select({ id: videos.id, title: videos.title, duration: videos.duration, thumbnailPath: videos.thumbnailPath, filepath: videos.filepath })
    .from(videos).where(eq(videos.userId, uid));

  const allPlaylists = await db.select({ id: playlists.id, name: playlists.name }).from(playlists).where(eq(playlists.userId, uid));
  const channels = await db.select().from(youtubeChannels).where(eq(youtubeChannels.userId, uid));

  return <RotationsClient initialRotations={allRotations} videos={allVideos} playlists={allPlaylists} youtubeChannels={channels} />;
}
