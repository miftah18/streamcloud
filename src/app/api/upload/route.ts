import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { videos, users } from '@/db/schema';
import { eq, sum } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folderId = (formData.get('folderId') as string) || null;

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    // Check disk limit
    const [user] = await db.select({ diskLimit: users.diskLimit }).from(users).where(eq(users.id, session.user.id)).limit(1);
    if (user?.diskLimit && user.diskLimit > 0) {
      const usage = await db.select({ total: sum(videos.fileSize) }).from(videos).where(eq(videos.userId, session.user.id));
      const currentUsage = Number(usage[0]?.total || 0);
      if (currentUsage + file.size > user.diskLimit) {
        return NextResponse.json({ error: 'Disk limit exceeded' }, { status: 400 });
      }
    }

    const isAudio = file.type.startsWith('audio/') || file.name.match(/\.(mp3|aac|m4a|flac|wav)$/i);
    const subdir = isAudio ? 'audio' : 'videos';
    const ext = path.extname(file.name) || (isAudio ? '.mp3' : '.mp4');
    const filename = `${uuidv4()}${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', subdir);
    fs.mkdirSync(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    const relativePath = `/uploads/${subdir}/${filename}`;
    const title = path.basename(file.name, ext);

    // Generate thumbnail using ffmpeg
    let thumbnailPath: string | null = null;
    if (!isAudio) {
      try {
        const ffmpeg = require('fluent-ffmpeg');
        const { path: ffmpegBin } = require('@ffmpeg-installer/ffmpeg');
        if (!fs.existsSync('/usr/bin/ffmpeg')) ffmpeg.setFfmpegPath(ffmpegBin);

        const thumbDir = path.join(process.cwd(), 'public', 'uploads', 'thumbnails');
        fs.mkdirSync(thumbDir, { recursive: true });
        const thumbFile = `thumb-${uuidv4()}.jpg`;

        await new Promise<void>((resolve, reject) => {
          ffmpeg(filePath)
            .screenshots({ timestamps: ['10%'], filename: thumbFile, folder: thumbDir, size: '854x480' })
            .on('end', resolve)
            .on('error', reject);
        });
        thumbnailPath = `/uploads/thumbnails/${thumbFile}`;
      } catch (e) {
        console.error('Thumbnail generation failed:', e);
      }
    }

    // Get video metadata
    let duration: number | null = null;
    let resolution: string | null = null;
    let bitrate: number | null = null;
    let fps: string | null = null;
    let format: string | null = ext.replace('.', '');

    try {
      const ffmpeg = require('fluent-ffmpeg');
      const metadata = await new Promise<any>((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err: any, data: any) => err ? reject(err) : resolve(data));
      });
      const vs = metadata.streams?.find((s: any) => s.codec_type === 'video');
      duration = metadata.format?.duration || null;
      format = metadata.format?.format_name?.split(',')[0] || format;
      bitrate = metadata.format?.bit_rate ? Math.round(parseInt(metadata.format.bit_rate) / 1000) : null;
      if (vs) {
        resolution = `${vs.width}x${vs.height}`;
        const [n, d] = (vs.avg_frame_rate || '').split('/');
        if (n && d && parseInt(d) !== 0) fps = String(Math.round((parseInt(n) / parseInt(d)) * 100) / 100);
      }
    } catch {}

    const [video] = await db.insert(videos).values({
      id: uuidv4(), title, filepath: relativePath, thumbnailPath,
      fileSize: file.size, duration, format, resolution, bitrate, fps,
      userId: session.user.id, folderId: folderId || null,
    }).returning();

    return NextResponse.json({ success: true, video });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
