import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { videos, mediaFolders } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { GalleryClient } from '@/components/gallery/gallery-client';

export default async function GalleryPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const uid = session.user.id;

  const allVideos = await db.select().from(videos).where(eq(videos.userId, uid)).orderBy(desc(videos.createdAt));
  const folders = await db.select().from(mediaFolders).where(eq(mediaFolders.userId, uid)).orderBy(desc(mediaFolders.createdAt));

  return <GalleryClient initialVideos={allVideos} initialFolders={folders} />;
}
