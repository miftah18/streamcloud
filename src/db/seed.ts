import { db } from './index';
import { users, appSettings } from './schema';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('🌱 Seeding database...');

  const existing = await db.select().from(users).limit(1);
  if (existing.length > 0) {
    console.log('✅ Database already seeded. Skipping.');
    return;
  }

  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  await db.insert(users).values({
    id: uuidv4(),
    username: 'admin',
    password: hashedPassword,
    userRole: 'admin',
    status: 'active',
    welcomeShown: 0,
  });

  await db.insert(appSettings).values([
    { id: uuidv4(), key: 'app_name', value: 'StreamFlow' },
    { id: uuidv4(), key: 'allow_signup', value: 'true' },
    { id: uuidv4(), key: 'recaptcha_enabled', value: 'false' },
  ]);

  console.log('✅ Seed complete. Default admin: admin / Admin@123');
}

seed().catch(console.error);
