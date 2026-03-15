import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users, videos, streams } from '@/db/schema';
import { eq, count, sql } from 'drizzle-orm';
import { UsersClient } from '@/components/users/users-client';

export default async function UsersPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  if (session.user.role !== 'admin') redirect('/dashboard');

  const allUsers = await db.select({
    id: users.id, username: users.username, email: users.email,
    userRole: users.userRole, status: users.status,
    avatarPath: users.avatarPath, diskLimit: users.diskLimit,
    createdAt: users.createdAt,
    videoCount: sql<number>`(SELECT COUNT(*) FROM videos WHERE user_id = ${users.id})`,
    streamCount: sql<number>`(SELECT COUNT(*) FROM streams WHERE user_id = ${users.id})`,
    diskUsed: sql<number>`COALESCE((SELECT SUM(file_size) FROM videos WHERE user_id = ${users.id}), 0)`,
    liveStreams: sql<number>`(SELECT COUNT(*) FROM streams WHERE user_id = ${users.id} AND status = 'live')`,
  }).from(users).orderBy(users.createdAt);

  return <UsersClient users={allUsers} currentUserId={session.user.id} />;
}
