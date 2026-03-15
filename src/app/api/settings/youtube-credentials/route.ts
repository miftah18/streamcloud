import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '@/lib/encryption';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { clientId, clientSecret } = await req.json();
  if (!clientId || !clientSecret) return NextResponse.json({ error: 'Both fields required' }, { status: 400 });
  await db.update(users).set({
    youtubeClientId: clientId,
    youtubeClientSecret: encrypt(clientSecret),
    updatedAt: new Date().toISOString(),
  }).where(eq(users.id, session.user.id));
  return NextResponse.json({ success: true });
}
