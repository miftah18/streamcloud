import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function requireAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'admin') return null;
  return session;
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
  const { userId, status } = await req.json();
  if (!userId || !['active','inactive'].includes(status))
    return NextResponse.json({ success: false, message: 'Invalid' }, { status: 400 });
  if (userId === session.user.id)
    return NextResponse.json({ success: false, message: "Can't change your own status" }, { status: 400 });
  await db.update(users).set({ status, updatedAt: new Date().toISOString() }).where(eq(users.id, userId));
  return NextResponse.json({ success: true, message: `User ${status === 'active' ? 'activated' : 'deactivated'}` });
}
