import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users, youtubeChannels } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { decrypt, encrypt } from '@/lib/encryption';
import { google } from 'googleapis';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.redirect(new URL('/login', req.url));

  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(new URL('/settings?error=youtube-auth-failed&tab=youtube', req.url));
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
    const clientSecret = decrypt(user.youtubeClientSecret!);
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    const host = req.headers.get('host');
    const redirectUri = `${proto}://${host}/auth/youtube/callback`;

    const oauth2Client = new google.auth.OAuth2(user.youtubeClientId!, clientSecret, redirectUri);
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
    const channelRes = await youtube.channels.list({ part: ['snippet', 'statistics'], mine: true });
    const ch = channelRes.data.items?.[0];
    if (!ch) return NextResponse.redirect(new URL('/settings?error=no-channel&tab=youtube', req.url));

    const channelData = {
      channelId: ch.id!,
      channelName: ch.snippet!.title!,
      channelThumbnail: ch.snippet?.thumbnails?.default?.url || null,
      subscriberCount: ch.statistics?.subscriberCount || '0',
      accessToken: tokens.access_token ? encrypt(tokens.access_token) : null,
      refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
    };

    const [existing] = await db.select({ id: youtubeChannels.id }).from(youtubeChannels)
      .where(and(eq(youtubeChannels.userId, session.user.id), eq(youtubeChannels.channelId, ch.id!)))
      .limit(1);

    const hasDefault = (await db.select({ id: youtubeChannels.id }).from(youtubeChannels)
      .where(and(eq(youtubeChannels.userId, session.user.id), eq(youtubeChannels.isDefault, true))).limit(1)).length > 0;

    if (existing) {
      await db.update(youtubeChannels).set({ ...channelData, updatedAt: new Date().toISOString() }).where(eq(youtubeChannels.id, existing.id));
    } else {
      await db.insert(youtubeChannels).values({ id: uuidv4(), userId: session.user.id, isDefault: !hasDefault, ...channelData });
    }

    return NextResponse.redirect(new URL('/settings?success=youtube-connected&tab=youtube', req.url));
  } catch (err: any) {
    console.error('YouTube OAuth error:', err);
    return NextResponse.redirect(new URL(`/settings?error=${encodeURIComponent(err.message)}&tab=youtube`, req.url));
  }
}
