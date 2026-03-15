import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '--';
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '--';
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '--';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDateTime(dateStr);
}

export function detectPlatform(rtmpUrl: string): { platform: string; color: string } {
  const url = rtmpUrl.toLowerCase();
  if (url.includes('youtube')) return { platform: 'YouTube', color: '#FF0000' };
  if (url.includes('facebook')) return { platform: 'Facebook', color: '#1877F2' };
  if (url.includes('twitch')) return { platform: 'Twitch', color: '#9146FF' };
  if (url.includes('tiktok')) return { platform: 'TikTok', color: '#000000' };
  if (url.includes('instagram')) return { platform: 'Instagram', color: '#E1306C' };
  if (url.includes('shopee')) return { platform: 'Shopee Live', color: '#EE4D2D' };
  if (url.includes('restream')) return { platform: 'Restream.io', color: '#00C4B4' };
  return { platform: 'Custom RTMP', color: '#6366F1' };
}

export function getPlatformBadgeClass(platform: string | null | undefined): string {
  const map: Record<string, string> = {
    'YouTube': 'bg-red-500/10 text-red-500 border-red-500/20',
    'Facebook': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    'Twitch': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
    'TikTok': 'bg-neutral-500/10 text-neutral-300 border-neutral-500/20',
    'Instagram': 'bg-pink-500/10 text-pink-500 border-pink-500/20',
    'Shopee Live': 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    'Restream.io': 'bg-teal-500/10 text-teal-500 border-teal-500/20',
  };
  return map[platform ?? ''] || 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
}

export function getStatusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    'live': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    'scheduled': 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    'offline': 'bg-neutral-500/15 text-neutral-400 border-neutral-500/25',
  };
  return map[status] || map['offline'];
}

export function isAudioFile(filepath: string): boolean {
  const p = filepath.toLowerCase();
  return p.includes('/audio/') || p.endsWith('.m4a') || p.endsWith('.aac') || p.endsWith('.mp3');
}
