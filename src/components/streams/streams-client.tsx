'use client';
import { useState, useCallback } from 'react';
import {
  IconPlus, IconBroadcast, IconPlayerPlay, IconPlayerStop,
  IconEdit, IconTrash, IconSearch, IconFilter, IconCircleFilled,
  IconClock, IconVideo, IconCalendar, IconLoader2, IconTerminal2,
  IconDotsVertical, IconRefresh
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { formatDateTime, getStatusBadgeClass, getPlatformBadgeClass, formatDuration } from '@/lib/utils';
import { StreamModal } from './stream-modal';
import { StreamLogsModal } from './stream-logs-modal';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface Video { id: string; title: string; duration: number | null; thumbnailPath: string | null; filepath: string; }
interface Playlist { id: string; name: string; }
interface Stream { id: string; title: string; status: string; platform: string | null; rtmpUrl: string; streamKey: string; videoId: string | null; bitrate: number; resolution: string | null; fps: number; loopVideo: boolean; scheduleTime: string | null; endTime: string | null; createdAt: string | null; updatedAt: string | null; }

interface Props { initialStreams: Stream[]; videos: Video[]; playlists: Playlist[]; }

const STATUS_FILTERS = ['all', 'live', 'scheduled', 'offline'] as const;

export function StreamsClient({ initialStreams, videos, playlists }: Props) {
  const [streamsList, setStreamsList] = useState<Stream[]>(initialStreams);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editStream, setEditStream] = useState<Stream | null>(null);
  const [logsStreamId, setLogsStreamId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch('/api/streams');
    const data = await res.json();
    if (data.success) setStreamsList(data.streams);
  }, []);

  const displayed = streamsList.filter(s => {
    const matchFilter = filter === 'all' || s.status === filter;
    const matchSearch = !search || s.title.toLowerCase().includes(search.toLowerCase()) || (s.platform || '').toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  async function toggleStatus(stream: Stream) {
    const newStatus = stream.status === 'live' ? 'offline' : 'live';
    setActionLoading(stream.id);
    try {
      const res = await fetch(`/api/streams/${stream.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed'); return; }
      setStreamsList(prev => prev.map(s => s.id === stream.id ? { ...s, status: newStatus } : s));
      toast.success(newStatus === 'live' ? '🔴 Stream started!' : '⏹ Stream stopped');
    } finally {
      setActionLoading(null);
    }
  }

  async function deleteStream() {
    if (!deleteId) return;
    const res = await fetch(`/api/streams/${deleteId}`, { method: 'DELETE' });
    if (res.ok) {
      setStreamsList(prev => prev.filter(s => s.id !== deleteId));
      toast.success('Stream deleted');
    } else toast.error('Failed to delete');
    setDeleteId(null);
  }

  function handleSaved(stream: Stream) {
    setStreamsList(prev => {
      const exists = prev.find(s => s.id === stream.id);
      return exists ? prev.map(s => s.id === stream.id ? stream : s) : [stream, ...prev];
    });
    setModalOpen(false);
    setEditStream(null);
  }

  const liveCount = streamsList.filter(s => s.status === 'live').length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Streams</h1>
          <p className="page-subtitle">
            {liveCount > 0
              ? <span className="text-emerald-400 flex items-center gap-1.5"><IconCircleFilled size={8} className="animate-pulse-dot" />{liveCount} stream{liveCount > 1 ? 's' : ''} live</span>
              : `${streamsList.length} stream${streamsList.length !== 1 ? 's' : ''} total`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={refresh} className="btn-icon" title="Refresh">
            <IconRefresh size={15} />
          </button>
          <button onClick={() => { setEditStream(null); setModalOpen(true); }} className="btn-primary">
            <IconPlus size={16} /> New Stream
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input className="sf-input pl-9 h-9 text-xs" placeholder="Search streams…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-1 bg-white/[0.04] rounded-lg p-1 border border-white/[0.07]">
          {STATUS_FILTERS.map(f => (
            <button key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${filter === f ? 'bg-violet-600 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}
            >{f}</button>
          ))}
        </div>
      </div>

      {/* Stream Cards */}
      {displayed.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <IconBroadcast size={40} className="text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No streams found</p>
          <p className="text-sm text-neutral-600 mt-1">Create your first stream to get started</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary mt-4 mx-auto">
            <IconPlus size={16} /> Create Stream
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map(stream => (
            <StreamCard
              key={stream.id} stream={stream}
              actionLoading={actionLoading === stream.id}
              menuOpen={openMenu === stream.id}
              onToggleMenu={() => setOpenMenu(openMenu === stream.id ? null : stream.id)}
              onToggleStatus={() => toggleStatus(stream)}
              onEdit={() => { setEditStream(stream); setModalOpen(true); setOpenMenu(null); }}
              onLogs={() => { setLogsStreamId(stream.id); setOpenMenu(null); }}
              onDelete={() => { setDeleteId(stream.id); setOpenMenu(null); }}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <StreamModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditStream(null); }}
        onSaved={handleSaved}
        editStream={editStream}
        videos={videos}
        playlists={playlists}
      />
      {logsStreamId && (
        <StreamLogsModal streamId={logsStreamId} onClose={() => setLogsStreamId(null)} />
      )}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Stream?"
        description="This will permanently delete this stream configuration. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={deleteStream}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

function StreamCard({ stream, actionLoading, menuOpen, onToggleMenu, onToggleStatus, onEdit, onLogs, onDelete }: {
  stream: Stream; actionLoading: boolean; menuOpen: boolean;
  onToggleMenu: () => void; onToggleStatus: () => void;
  onEdit: () => void; onLogs: () => void; onDelete: () => void;
}) {
  const isLive = stream.status === 'live';
  const isScheduled = stream.status === 'scheduled';

  return (
    <div className={`glass-card relative overflow-hidden transition-all duration-200 ${isLive ? 'ring-1 ring-emerald-500/30' : ''}`}>
      {/* Live indicator bar */}
      {isLive && <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-emerald-400 to-transparent" />}

      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${getStatusBadgeClass(stream.status)} flex items-center gap-1`}>
                {isLive && <IconCircleFilled size={6} className="animate-pulse-dot" />}
                {stream.status}
              </span>
              {stream.platform && (
                <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${getPlatformBadgeClass(stream.platform)}`}>
                  {stream.platform}
                </span>
              )}
            </div>
            <h3 className="font-semibold text-neutral-100 text-sm truncate" title={stream.title}>{stream.title}</h3>
          </div>
          {/* Menu */}
          <div className="relative flex-shrink-0">
            <button onClick={onToggleMenu} className="btn-icon w-7 h-7">
              <IconDotsVertical size={14} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 z-30 w-40 glass-card py-1 shadow-xl border border-white/10 animate-fade-in">
                <button onClick={onEdit} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-300 hover:bg-white/5 hover:text-neutral-100 transition-colors">
                  <IconEdit size={14} /> Edit
                </button>
                <button onClick={onLogs} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-300 hover:bg-white/5 hover:text-neutral-100 transition-colors">
                  <IconTerminal2 size={14} /> Logs
                </button>
                <div className="h-px bg-white/5 my-1" />
                <button onClick={onDelete} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                  <IconTrash size={14} /> Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <IconVideo size={12} />
            <span className="truncate">{stream.resolution || '1280x720'} • {stream.fps}fps • {stream.bitrate}kbps</span>
          </div>
          {isScheduled && stream.scheduleTime && (
            <div className="flex items-center gap-2 text-xs text-amber-500/80">
              <IconCalendar size={12} />
              <span>{formatDateTime(stream.scheduleTime)}</span>
            </div>
          )}
        </div>

        {/* Action */}
        <button
          onClick={onToggleStatus}
          disabled={actionLoading}
          className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
            isLive
              ? 'bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400'
              : 'bg-violet-600 hover:bg-violet-500 text-white'
          } disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {actionLoading ? (
            <IconLoader2 size={15} className="animate-spin" />
          ) : isLive ? (
            <><IconPlayerStop size={15} /> Stop Stream</>
          ) : (
            <><IconPlayerPlay size={15} /> Start Stream</>
          )}
        </button>
      </div>
    </div>
  );
}
