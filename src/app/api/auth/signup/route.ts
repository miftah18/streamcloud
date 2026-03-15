import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hash } from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (!username?.trim() || !password) return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    if (username.length < 3 || username.length > 20) return NextResponse.json({ error: 'Username must be 3–20 characters' }, { status: 400 });
    if (!/^[a-zA-Z0-9_]+$/.test(username)) return NextResponse.json({ error: 'Username: letters, numbers, underscores only' }, { status: 400 });
    if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
    if (existing) return NextResponse.json({ error: 'Username already taken' }, { status: 400 });

    const hashed = await hash(password, 10);
    // Count users — first user becomes admin+active, rest need activation
    const allUsers = await db.select({ id: users.id }).from(users).limit(1);
    const isFirst = allUsers.length === 0;

    await db.insert(users).values({
      id: uuidv4(), username: username.trim(), password: hashed,
      userRole: isFirst ? 'admin' : 'member',
      status: isFirst ? 'active' : 'inactive',
    });

    return NextResponse.json({ success: true, message: isFirst ? 'Admin account created' : 'Account created, awaiting approval' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
