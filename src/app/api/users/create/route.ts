import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hash } from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

async function requireAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'admin') return null;
  return session;
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
  const { username, password, role, status, diskLimit } = await req.json();
  if (!username || !password) return NextResponse.json({ success: false, message: 'Username and password required' }, { status: 400 });

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  if (existing) return NextResponse.json({ success: false, message: 'Username already exists' }, { status: 400 });

  const hashed = await hash(password, 10);
  const id = uuidv4();
  await db.insert(users).values({ id, username, password: hashed, userRole: role || 'member', status: status || 'active', diskLimit: diskLimit || 0 });
  return NextResponse.json({ success: true, message: 'User created', userId: id });
}
