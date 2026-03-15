'use client';
import { useState } from 'react';
import { IconHistory, IconTrash, IconSearch, IconBroadcast, IconClock, IconFilter } from '@tabler/icons-react';
import { toast } from 'sonner';
import { formatDateTime, formatDuration, getPlatformBadgeClass } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface HistoryItem { id: string; title: string; platform: string | null; resolution: string | null; bitrate: number | null; fps: number | null; startTime: string | null; endTime: string | null; duration: number | null; createdAt: string | null; }
interface Props { initialHistory: HistoryItem[]; }

export function HistoryClient({ initialHistory }: Props) {
  const [history, setHistory] = useState<HistoryItem[]>(initialHistory);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const platforms = ['all', ...Array.from(new Set(history.map(h => h.platform).filter(Boolean))) as string[]];

  const filtered = history.filter(h => {
    const matchSearch = !search || h.title.toLowerCase().includes(search.toLowerCase());
    const matchPlatform = platformFilter === 'all' || h.platform === platformFilter;
    return matchSearch && matchPlatform;
  });

  async function deleteItem() {
    if (!deleteId) return;
    const res = await fetch(`/api/history/${deleteId}`, { method: 'DELETE' });
    if (res.ok) { setHistory(p => p.filter(h => h.id !== deleteId)); toast.success('Deleted'); }
    else toast.error('Failed');
    setDeleteId(null);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Stream History</h1>
          <p className="page-subtitle">{history.length} records</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input className="sf-input pl-8 h-9 text-xs w-56" placeholder="Search history…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-1 bg-white/[0.04] rounded-lg p-1 border border-white/[0.07]">
          {platforms.map(p => (
            <button key={p} onClick={() => setPlatformFilter(p)}
              className={`px-3 py-1.5 rounded text-xs font-medium capitalize transition-all ${platformFilter === p ? 'bg-violet-600 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <IconHistory size={40} className="text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No history found</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="sf-table">
            <thead>
              <tr>
                <th>Stream</th><th>Platform</th><th>Quality</th><th>Started</th><th>Duration</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                        <IconBroadcast size={13} className="text-violet-400" />
                      </div>
                      <span className="font-medium text-neutral-200">{item.title}</span>
                    </div>
                  </td>
                  <td>
                    {item.platform ? (
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${getPlatformBadgeClass(item.platform)}`}>
                        {item.platform}
                      </span>
                    ) : <span className="text-neutral-600">—</span>}
                  </td>
                  <td>
                    <span className="text-xs text-neutral-500 font-mono">
                      {[item.resolution, item.fps && `${item.fps}fps`, item.bitrate && `${item.bitrate}kbps`].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                      <IconClock size={12} />
                      {formatDateTime(item.startTime)}
                    </div>
                  </td>
                  <td>
                    <span className="text-xs font-mono text-neutral-500">
                      {item.duration ? formatDuration(item.duration * 60) : '—'}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => setDeleteId(item.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10">
                      <IconTrash size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog open={!!deleteId} title="Delete History?" description="Remove this stream history record." confirmLabel="Delete" destructive onConfirm={deleteItem} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
