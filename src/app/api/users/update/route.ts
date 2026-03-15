import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hash } from 'bcryptjs';

async function requireAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'admin') return null;
  return session;
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
  const { userId, username, role, status, diskLimit, password } = await req.json();
  if (!userId) return NextResponse.json({ success: false, message: 'userId required' }, { status: 400 });

  const updates: any = { updatedAt: new Date().toISOString() };
  if (username) updates.username = username;
  if (role) updates.userRole = role;
  if (status) updates.status = status;
  if (diskLimit !== undefined) updates.diskLimit = diskLimit;
  if (password) updates.password = await hash(password, 10);

  await db.update(users).set(updates).where(eq(users.id, userId));
  return NextResponse.json({ success: true, message: 'User updated' });
}
