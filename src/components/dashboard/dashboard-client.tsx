'use client';
import { IconBroadcast, IconVideo, IconCalendar, IconDatabase, IconCircleFilled, IconClock } from '@tabler/icons-react';
import Link from 'next/link';
import { formatFileSize, formatDateTime, getPlatformBadgeClass, getStatusBadgeClass } from '@/lib/utils';

interface Props {
  stats: {
    liveStreams: number; scheduledStreams: number; totalStreams: number;
    totalVideos: number; diskUsed: number; diskLimit: number;
  };
  recentStreams: any[];
  recentHistory: any[];
}

export function DashboardClient({ stats, recentStreams, recentHistory }: Props) {
  const diskPct = stats.diskLimit > 0 ? Math.min((stats.diskUsed / stats.diskLimit) * 100, 100) : 0;

  const statCards = [
    { label: 'Live Now', value: stats.liveStreams, icon: IconBroadcast, color: 'text-emerald-400', bg: 'bg-emerald-500/10', live: true },
    { label: 'Scheduled', value: stats.scheduledStreams, icon: IconCalendar, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Total Streams', value: stats.totalStreams, icon: IconBroadcast, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Videos', value: stats.totalVideos, icon: IconVideo, color: 'text-sky-400', bg: 'bg-sky-500/10' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg, live }) => (
          <div key={label} className="glass-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-neutral-500 font-medium">{label}</p>
                <p className={`text-3xl font-display font-bold mt-1.5 ${color}`}>{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
                <Icon size={20} className={color} />
              </div>
            </div>
            {live && value > 0 && (
              <div className="flex items-center gap-1.5 mt-3">
                <IconCircleFilled size={8} className="text-emerald-400 animate-pulse-dot" />
                <span className="text-xs text-emerald-400">Streaming live</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Disk usage */}
      {stats.diskLimit > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <IconDatabase size={16} className="text-neutral-400" />
              <span className="text-sm font-medium text-neutral-300">Storage Usage</span>
            </div>
            <span className="text-sm text-neutral-400">
              {formatFileSize(stats.diskUsed)} / {formatFileSize(stats.diskLimit)}
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${diskPct > 85 ? 'bg-red-500' : diskPct > 60 ? 'bg-amber-500' : 'bg-violet-500'}`}
              style={{ width: `${diskPct}%` }}
            />
          </div>
          <p className="text-xs text-neutral-600 mt-1.5">{diskPct.toFixed(1)}% used</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Streams */}
        <div className="glass-card">
          <div className="flex items-center justify-between p-5 border-b border-white/5">
            <h3 className="font-display font-semibold text-neutral-100">Recent Streams</h3>
            <Link href="/streams" className="text-xs text-violet-400 hover:text-violet-300 transition-colors">View all →</Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {recentStreams.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-600">No streams yet</div>
            ) : recentStreams.map(stream => (
              <div key={stream.id} className="flex items-center gap-3 p-4 hover:bg-white/[0.02] transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-200 truncate">{stream.title}</p>
                  <p className="text-xs text-neutral-600 mt-0.5">{stream.platform || 'Custom RTMP'}</p>
                </div>
                <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${getStatusBadgeClass(stream.status)}`}>
                  {stream.status === 'live' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse-dot" />}
                  {stream.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent History */}
        <div className="glass-card">
          <div className="flex items-center justify-between p-5 border-b border-white/5">
            <h3 className="font-display font-semibold text-neutral-100">Stream History</h3>
            <Link href="/history" className="text-xs text-violet-400 hover:text-violet-300 transition-colors">View all →</Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {recentHistory.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-600">No history yet</div>
            ) : recentHistory.map(h => (
              <div key={h.id} className="flex items-center gap-3 p-4 hover:bg-white/[0.02] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                  <IconBroadcast size={14} className="text-violet-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-200 truncate">{h.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <IconClock size={11} className="text-neutral-600" />
                    <span className="text-xs text-neutral-600">{formatDateTime(h.startTime)}</span>
                  </div>
                </div>
                {h.platform && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${getPlatformBadgeClass(h.platform)}`}>
                    {h.platform}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
