import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { mediaFolders, videos } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [folder] = await db.select().from(mediaFolders).where(and(eq(mediaFolders.id, params.id), eq(mediaFolders.userId, session.user.id))).limit(1);
  if (!folder) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const folderVideos = await db.select().from(videos).where(eq(videos.folderId, params.id));
  for (const v of folderVideos) {
    try {
      const fp = path.join(process.cwd(), 'public', v.filepath);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
      if (v.thumbnailPath) { const tp = path.join(process.cwd(), 'public', v.thumbnailPath); if (fs.existsSync(tp)) fs.unlinkSync(tp); }
    } catch {}
    await db.delete(videos).where(eq(videos.id, v.id));
  }
  await db.delete(mediaFolders).where(eq(mediaFolders.id, params.id));
  return NextResponse.json({ success: true });
}
