import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { db } from '@/db';
import { streams, streamHistory } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

let ffmpegPath = 'ffmpeg';
try {
  if (fs.existsSync('/usr/bin/ffmpeg')) ffmpegPath = '/usr/bin/ffmpeg';
  else ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
} catch {}

interface ActiveStream { process: ChildProcess; streamId: string; userId: string; startedAt: Date; }
interface LogEntry { timestamp: string; message: string; }

const activeStreams = new Map<string, ActiveStream>();
const streamLogs = new Map<string, LogEntry[]>();
const startingStreams = new Set<string>();
const stoppingStreams = new Set<string>();
const retryCount = new Map<string, number>();

const MAX_LOG = 100;
const MAX_RETRY = 15;

function log(streamId: string, msg: string) {
  if (!streamLogs.has(streamId)) streamLogs.set(streamId, []);
  const logs = streamLogs.get(streamId)!;
  logs.push({ timestamp: new Date().toISOString(), message: msg });
  if (logs.length > MAX_LOG) logs.shift();
}

export function getLogs(streamId: string): LogEntry[] { return streamLogs.get(streamId) || []; }
export function isActive(streamId: string): boolean { return activeStreams.has(streamId); }
export function isStarting(streamId: string): boolean { return startingStreams.has(streamId); }

export async function startStream(streamId: string): Promise<{ success: boolean; error?: string }> {
  if (startingStreams.has(streamId)) return { success: false, error: 'Already starting' };
  startingStreams.add(streamId);
  try {
    const [stream] = await db.select().from(streams).where(eq(streams.id, streamId)).limit(1);
    if (!stream) return { success: false, error: 'Stream not found' };
    if (!stream.videoId) return { success: false, error: 'No video attached to stream' };

    // Get video path
    const { videos } = await import('@/db/schema');
    const [video] = await db.select().from(videos).where(eq(videos.id, stream.videoId)).limit(1);
    if (!video) return { success: false, error: 'Video not found' };

    const inputPath = path.join(process.cwd(), 'public', video.filepath);
    if (!fs.existsSync(inputPath)) return { success: false, error: 'Video file missing on disk' };

    const rtmpDest = stream.isYoutubeApi
      ? `rtmp://a.rtmp.youtube.com/live2/${stream.streamKey}`
      : `${stream.rtmpUrl}/${stream.streamKey}`;

    const [w, h] = (stream.resolution || '1280x720').split('x').map(Number);
    const fps = stream.fps || 30;
    const bitrate = stream.bitrate || 2500;

    const args = [
      '-re',
      '-stream_loop', stream.loopVideo ? '-1' : '0',
      '-i', inputPath,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-b:v', `${bitrate}k`,
      '-maxrate', `${Math.round(bitrate * 1.5)}k`,
      '-bufsize', `${bitrate * 2}k`,
      '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=${fps}`,
      '-g', String(fps * 2),
      '-keyint_min', String(fps),
      '-sc_threshold', '0',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ar', '44100',
      '-f', 'flv',
      rtmpDest,
    ];

    log(streamId, `▶ Starting stream → ${stream.platform || 'Custom'}: ${rtmpDest}`);
    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });

    activeStreams.set(streamId, { process: proc, streamId, userId: stream.userId, startedAt: new Date() });

    proc.stderr?.on('data', (d: Buffer) => {
      const lines = d.toString().split('\n').filter(l => l.trim());
      lines.forEach(l => log(streamId, l));
    });

    proc.on('exit', async (code, signal) => {
      activeStreams.delete(streamId);
      startingStreams.delete(streamId);

      if (stoppingStreams.has(streamId)) {
        stoppingStreams.delete(streamId);
        log(streamId, '⏹ Stream stopped by user');
        await db.update(streams).set({ status: 'offline', statusUpdatedAt: new Date().toISOString() }).where(eq(streams.id, streamId));
        return;
      }

      const count = retryCount.get(streamId) || 0;
      if (count < MAX_RETRY) {
        retryCount.set(streamId, count + 1);
        const delay = Math.min(2000 * Math.pow(1.5, count), 30000);
        log(streamId, `⚠ Process exited (${code}). Retry ${count + 1}/${MAX_RETRY} in ${Math.round(delay / 1000)}s`);
        setTimeout(() => startStream(streamId), delay);
      } else {
        retryCount.delete(streamId);
        log(streamId, '❌ Max retries reached. Stream offline.');
        await db.update(streams).set({ status: 'offline', statusUpdatedAt: new Date().toISOString() }).where(eq(streams.id, streamId));
      }
    });

    proc.on('error', (err) => log(streamId, `Process error: ${err.message}`));

    await db.update(streams).set({ status: 'live', startTime: new Date().toISOString(), statusUpdatedAt: new Date().toISOString() }).where(eq(streams.id, streamId));

    // Record history
    await db.insert(streamHistory).values({
      id: uuidv4(), streamId, title: stream.title, platform: stream.platform,
      platformIcon: stream.platformIcon, videoId: stream.videoId,
      resolution: stream.resolution, bitrate: stream.bitrate, fps: stream.fps,
      startTime: new Date().toISOString(), userId: stream.userId,
    });

    return { success: true };
  } catch (err: any) {
    startingStreams.delete(streamId);
    log(streamId, `Error: ${err.message}`);
    return { success: false, error: err.message };
  }
}

export async function stopStream(streamId: string): Promise<{ success: boolean }> {
  const proc = activeStreams.get(streamId);
  stoppingStreams.add(streamId);
  if (proc) {
    proc.process.kill('SIGTERM');
    setTimeout(() => { if (activeStreams.has(streamId)) activeStreams.get(streamId)?.process.kill('SIGKILL'); }, 5000);
  }
  await db.update(streams).set({ status: 'offline', statusUpdatedAt: new Date().toISOString() }).where(eq(streams.id, streamId));
  return { success: true };
}

export async function syncStatuses() {
  const liveStreams = await db.select({ id: streams.id }).from(streams).where(eq(streams.status, 'live'));
  for (const s of liveStreams) {
    if (!activeStreams.has(s.id)) {
      await db.update(streams).set({ status: 'offline' }).where(eq(streams.id, s.id));
    }
  }
}
