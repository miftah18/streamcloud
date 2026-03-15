import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ success: false, message: 'userId required' }, { status: 400 });
  if (userId === session.user.id)
    return NextResponse.json({ success: false, message: "Can't delete your own account" }, { status: 400 });
  await db.delete(users).where(eq(users.id, userId));
  return NextResponse.json({ success: true, message: 'User deleted' });
}
