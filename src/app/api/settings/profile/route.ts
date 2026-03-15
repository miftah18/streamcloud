import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { username } = await req.json();
  if (!username?.trim()) return NextResponse.json({ error: 'Username required' }, { status: 400 });
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return NextResponse.json({ error: 'Invalid username format' }, { status: 400 });

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  if (existing && existing.id !== session.user.id) return NextResponse.json({ error: 'Username taken' }, { status: 400 });

  await db.update(users).set({ username, updatedAt: new Date().toISOString() }).where(eq(users.id, session.user.id));
  return NextResponse.json({ success: true });
}
