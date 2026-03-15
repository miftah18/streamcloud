'use client';
import { useState } from 'react';
import { IconPlus, IconRepeat, IconTrash, IconEdit, IconPlayerPlay, IconPlayerStop,
         IconPause, IconClock, IconX, IconLoader2, IconCircleFilled } from '@tabler/icons-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface Rotation { id: string; name: string; status: string; startTime: string; endTime: string; repeatMode: string; createdAt: string | null; itemCount: number; }
interface Video { id: string; title: string; duration: number | null; filepath: string; }
interface Playlist { id: string; name: string; }
interface Channel { id: string; channelName: string; isDefault: boolean; }
interface Props { initialRotations: Rotation[]; videos: Video[]; playlists: Playlist[]; youtubeChannels: Channel[]; }

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  paused: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  inactive: 'bg-neutral-500/15 text-neutral-400 border-neutral-500/20',
};

export function RotationsClient({ initialRotations, videos, playlists, youtubeChannels }: Props) {
  const [rotations, setRotations] = useState<Rotation[]>(initialRotations);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Rotation | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  async function handleAction(id: string, action: 'activate' | 'pause' | 'stop') {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/rotations/${id}/${action}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed'); return; }
      const newStatus = action === 'activate' ? 'active' : action === 'pause' ? 'paused' : 'inactive';
      setRotations(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
      toast.success(`Rotation ${action}d`);
    } finally { setActionLoading(null); }
  }

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/rotations/${deleteId}`, { method: 'DELETE' });
    if (res.ok) { setRotations(p => p.filter(r => r.id !== deleteId)); toast.success('Rotation deleted'); }
    else toast.error('Failed to delete');
    setDeleteId(null);
  }

  function handleSaved(r: Rotation) {
    setRotations(prev => { const e = prev.find(x => x.id === r.id); return e ? prev.map(x => x.id === r.id ? r : x) : [r, ...prev]; });
    setModalOpen(false); setEditItem(null);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Rotations</h1>
          <p className="page-subtitle">Automated stream scheduling</p>
        </div>
        <button onClick={() => { setEditItem(null); setModalOpen(true); }} className="btn-primary">
          <IconPlus size={16} /> New Rotation
        </button>
      </div>

      {rotations.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <IconRepeat size={40} className="text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No rotations yet</p>
          <p className="text-sm text-neutral-600 mt-1">Create automated stream schedules</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary mt-4 mx-auto"><IconPlus size={16} /> Create Rotation</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rotations.map(r => {
            const loading = actionLoading === r.id;
            return (
              <div key={r.id} className={`glass-card p-4 ${r.status === 'active' ? 'ring-1 ring-emerald-500/25' : ''}`}>
                {r.status === 'active' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 to-transparent rounded-t-xl" />}
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 ${STATUS_COLOR[r.status]}`}>
                    {r.status === 'active' && <IconCircleFilled size={6} className="animate-pulse-dot" />}
                    {r.status}
                  </span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditItem(r); setModalOpen(true); }} className="btn-icon w-7 h-7"><IconEdit size={13} /></button>
                    <button onClick={() => setDeleteId(r.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10"><IconTrash size={13} /></button>
                  </div>
                </div>
                <h3 className="font-semibold text-neutral-100 mb-2">{r.name}</h3>
                <div className="space-y-1 mb-4 text-xs text-neutral-500">
                  <div className="flex items-center gap-1.5"><IconClock size={12} />{r.startTime} – {r.endTime}</div>
                  <div>{r.itemCount} item{r.itemCount !== 1 ? 's' : ''} · {r.repeatMode}</div>
                </div>
                <div className="flex items-center gap-2">
                  {r.status !== 'active' && (
                    <button onClick={() => handleAction(r.id, 'activate')} disabled={loading}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-all disabled:opacity-60">
                      {loading ? <IconLoader2 size={13} className="animate-spin" /> : <IconPlayerPlay size={13} />}
                      Activate
                    </button>
                  )}
                  {r.status === 'active' && (
                    <>
                      <button onClick={() => handleAction(r.id, 'pause')} disabled={loading}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/25 text-amber-400 transition-all disabled:opacity-60">
                        {loading ? <IconLoader2 size={13} className="animate-spin" /> : <IconPause size={13} />}
                        Pause
                      </button>
                      <button onClick={() => handleAction(r.id, 'stop')} disabled={loading}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all disabled:opacity-60">
                        <IconPlayerStop size={13} /> Stop
                      </button>
                    </>
                  )}
                  {r.status === 'paused' && (
                    <button onClick={() => handleAction(r.id, 'stop')} disabled={loading}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all disabled:opacity-60">
                      <IconPlayerStop size={13} /> Stop
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <RotationModal open onClose={() => { setModalOpen(false); setEditItem(null); }}
          onSaved={handleSaved} editItem={editItem} videos={videos} playlists={playlists} youtubeChannels={youtubeChannels} />
      )}
      <ConfirmDialog open={!!deleteId} title="Delete Rotation?" description="This will permanently delete this rotation." confirmLabel="Delete" destructive onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}

function RotationModal({ open, onClose, onSaved, editItem, videos, playlists, youtubeChannels }: any) {
  const isEdit = !!editItem;
  const [form, setForm] = useState({
    name: editItem?.name || '',
    startTime: editItem?.startTime || '06:00',
    endTime: editItem?.endTime || '22:00',
    repeatMode: editItem?.repeatMode || 'daily',
    youtubeChannelId: '',
  });
  const [items, setItems] = useState<{ videoId: string; title: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  function addItem(id: string, type: 'video' | 'playlist') {
    const label = type === 'video' ? videos.find((v: any) => v.id === id)?.title : playlists.find((p: any) => p.id === id)?.name;
    if (label && !items.find(i => i.videoId === id)) setItems(prev => [...prev, { videoId: id, title: label }]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Name required'); return; }
    if (items.length === 0) { toast.error('Add at least one item'); return; }
    setLoading(true);
    try {
      const url = isEdit ? `/api/rotations/${editItem.id}` : '/api/rotations';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: items.map((it, i) => ({ videoId: it.videoId, title: it.title, orderIndex: i, privacy: 'unlisted', category: '22' })) }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed'); return; }
      toast.success(isEdit ? 'Rotation updated' : 'Rotation created');
      onSaved(data.rotation);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-full max-w-lg max-h-[85vh] overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-white/[0.07]">
          <h2 className="font-display font-semibold text-neutral-100">{isEdit ? 'Edit Rotation' : 'New Rotation'}</h2>
          <button onClick={onClose} className="btn-icon w-8 h-8"><IconX size={15} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Name</label>
            <input className="sf-input" value={form.name} onChange={set('name')} placeholder="Daily Rotation" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Start Time</label>
              <input type="time" className="sf-input" value={form.startTime} onChange={set('startTime')} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">End Time</label>
              <input type="time" className="sf-input" value={form.endTime} onChange={set('endTime')} required />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Repeat</label>
            <select className="sf-input" value={form.repeatMode} onChange={set('repeatMode')}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="once">Once</option>
            </select>
          </div>

          {/* Add content */}
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-2">Content Items</label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <select className="sf-input text-xs" onChange={e => { if (e.target.value) addItem(e.target.value, 'video'); e.target.value = ''; }}>
                <option value="">+ Add Video</option>
                {videos.map((v: any) => <option key={v.id} value={v.id}>{v.title}</option>)}
              </select>
              <select className="sf-input text-xs" onChange={e => { if (e.target.value) addItem(e.target.value, 'playlist'); e.target.value = ''; }}>
                <option value="">+ Add Playlist</option>
                {playlists.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            {items.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {items.map((it, i) => (
                  <div key={it.videoId} className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-white/[0.04] text-xs text-neutral-300">
                    <span className="text-neutral-600 w-4">{i + 1}.</span>
                    <span className="flex-1 truncate">{it.title}</span>
                    <button type="button" onClick={() => setItems(p => p.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300"><IconX size={11} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-white/[0.07]">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading && <IconLoader2 size={14} className="animate-spin" />}
              {isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
