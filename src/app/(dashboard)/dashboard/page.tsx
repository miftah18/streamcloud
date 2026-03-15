import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streams, videos, streamHistory, users } from '@/db/schema';
import { eq, count, sql, desc } from 'drizzle-orm';
import { formatFileSize, formatDuration } from '@/lib/utils';
import { DashboardClient } from '@/components/dashboard/dashboard-client';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const uid = session.user.id;

  const [streamStats] = await db.select({
    total: count(),
    live: sql<number>`SUM(CASE WHEN status = 'live' THEN 1 ELSE 0 END)`,
    scheduled: sql<number>`SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END)`,
  }).from(streams).where(eq(streams.userId, uid));

  const [videoStats] = await db.select({
    total: count(),
    totalSize: sql<number>`COALESCE(SUM(file_size), 0)`,
  }).from(videos).where(eq(videos.userId, uid));

  const recentStreams = await db.select().from(streams)
    .where(eq(streams.userId, uid))
    .orderBy(sql`CASE status WHEN 'live' THEN 1 WHEN 'scheduled' THEN 2 ELSE 3 END`, desc(streams.updatedAt))
    .limit(8);

  const recentHistory = await db.select().from(streamHistory)
    .where(eq(streamHistory.userId, uid))
    .orderBy(desc(streamHistory.createdAt))
    .limit(5);

  const [user] = await db.select({ diskLimit: users.diskLimit }).from(users).where(eq(users.id, uid)).limit(1);

  return (
    <DashboardClient
      stats={{
        liveStreams: Number(streamStats?.live || 0),
        scheduledStreams: Number(streamStats?.scheduled || 0),
        totalStreams: Number(streamStats?.total || 0),
        totalVideos: Number(videoStats?.total || 0),
        diskUsed: Number(videoStats?.totalSize || 0),
        diskLimit: user?.diskLimit || 0,
      }}
      recentStreams={recentStreams}
      recentHistory={recentHistory}
    />
  );
}
