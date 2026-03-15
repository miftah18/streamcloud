import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error('Username and password required');
        }
        const [user] = await db.select().from(users).where(eq(users.username, credentials.username)).limit(1);
        if (!user) throw new Error('Invalid username or password');
        const isValid = await compare(credentials.password, user.password);
        if (!isValid) throw new Error('Invalid username or password');
        if (user.status !== 'active') throw new Error('Account is not active. Contact administrator.');
        return { id: user.id, name: user.username, email: user.email ?? '', image: user.avatarPath ?? '', role: user.userRole };
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.username = user.name ?? '';
      }
      if (token.id) {
        const [dbUser] = await db.select({ id: users.id, username: users.username, userRole: users.userRole, status: users.status, avatarPath: users.avatarPath })
          .from(users).where(eq(users.id, token.id as string)).limit(1);
        if (dbUser) {
          token.role = dbUser.userRole;
          token.username = dbUser.username;
          token.picture = dbUser.avatarPath ?? undefined;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.username = token.username as string;
        session.user.image = token.picture as string | undefined ?? null;
      }
      return session;
    },
  },
  pages: { signIn: '/login', error: '/login' },
  secret: process.env.NEXTAUTH_SECRET,
};
