import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { apiKey } = await req.json();
  if (!apiKey?.trim()) return NextResponse.json({ error: 'API Key required' }, { status: 400 });
  await db.update(users).set({ gdriveApiKey: apiKey.trim(), updatedAt: new Date().toISOString() }).where(eq(users.id, session.user.id));
  return NextResponse.json({ success: true });
}
