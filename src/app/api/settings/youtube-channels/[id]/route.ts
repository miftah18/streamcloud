import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { youtubeChannels } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await db.delete(youtubeChannels).where(and(eq(youtubeChannels.id, params.id), eq(youtubeChannels.userId, session.user.id)));
  return NextResponse.json({ success: true });
}
