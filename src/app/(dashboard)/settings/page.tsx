import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users, youtubeChannels, appSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { SettingsClient } from '@/components/settings/settings-client';

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
  const channels = await db.select().from(youtubeChannels).where(eq(youtubeChannels.userId, session.user.id));
  const settings = await db.select().from(appSettings);
  const settingsMap = Object.fromEntries(settings.map(s => [s.key, s.value]));

  return (
    <SettingsClient
      user={{
        id: user.id,
        username: user.username,
        email: user.email || '',
        avatarPath: user.avatarPath || '',
        userRole: user.userRole,
        diskLimit: user.diskLimit,
        hasYoutubeCredentials: !!(user.youtubeClientId && user.youtubeClientSecret),
        gdriveApiKey: user.gdriveApiKey || '',
      }}
      youtubeChannels={channels}
      isAdmin={session.user.role === 'admin'}
      appSettings={settingsMap}
    />
  );
}
