import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { youtubeChannels } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await db.update(youtubeChannels).set({ isDefault: false }).where(eq(youtubeChannels.userId, session.user.id));
  await db.update(youtubeChannels).set({ isDefault: true }).where(eq(youtubeChannels.id, params.id));
  return NextResponse.json({ success: true });
}
