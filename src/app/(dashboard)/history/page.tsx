import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { streamHistory } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { HistoryClient } from '@/components/history/history-client';

export default async function HistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  const history = await db.select().from(streamHistory).where(eq(streamHistory.userId, session.user.id)).orderBy(desc(streamHistory.createdAt)).limit(100);
  return <HistoryClient initialHistory={history} />;
}
