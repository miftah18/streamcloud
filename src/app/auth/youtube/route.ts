import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { decrypt } from '@/lib/encryption';
import { google } from 'googleapis';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.redirect(new URL('/login', req.url));

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
  if (!user.youtubeClientId || !user.youtubeClientSecret) {
    return NextResponse.redirect(new URL('/settings?error=no-credentials&tab=youtube', req.url));
  }

  const clientSecret = decrypt(user.youtubeClientSecret);
  const proto = req.headers.get('x-forwarded-proto') || 'http';
  const host = req.headers.get('host');
  const redirectUri = `${proto}://${host}/auth/youtube/callback`;

  const oauth2Client = new google.auth.OAuth2(user.youtubeClientId, clientSecret, redirectUri);
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/youtube'],
    prompt: 'consent',
    state: session.user.id,
  });

  return NextResponse.redirect(authUrl);
}
