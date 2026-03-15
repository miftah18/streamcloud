'use client';
import { useState } from 'react';
import { IconPlus, IconListDetails, IconTrash, IconEdit, IconShuffle, IconVideo, IconMusic, IconLoader2, IconX, IconCheck } from '@tabler/icons-react';
import { toast } from 'sonner';
import { formatDuration, isAudioFile } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface Video { id: string; title: string; duration: number | null; thumbnailPath: string | null; filepath: string; }
interface Playlist { id: string; name: string; description: string | null; isShuffle: boolean; createdAt: string | null; videoCount: number; audioCount: number; }
interface Props { initialPlaylists: Playlist[]; videos: Video[]; }

export function PlaylistsClient({ initialPlaylists, videos }: Props) {
  const [lists, setLists] = useState<Playlist[]>(initialPlaylists);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Playlist | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch(`/api/playlists/${deleteId}`, { method: 'DELETE' });
    if (res.ok) { setLists(p => p.filter(l => l.id !== deleteId)); toast.success('Playlist deleted'); }
    else toast.error('Failed');
    setDeleteId(null);
  }

  function handleSaved(pl: Playlist) {
    setLists(prev => {
      const exists = prev.find(p => p.id === pl.id);
      return exists ? prev.map(p => p.id === pl.id ? pl : p) : [pl, ...prev];
    });
    setModalOpen(false); setEditItem(null);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Playlists</h1>
          <p className="page-subtitle">{lists.length} playlist{lists.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setEditItem(null); setModalOpen(true); }} className="btn-primary">
          <IconPlus size={16} /> New Playlist
        </button>
      </div>

      {lists.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <IconListDetails size={40} className="text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No playlists yet</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary mt-4 mx-auto"><IconPlus size={16} /> Create Playlist</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {lists.map(pl => (
            <div key={pl.id} className="glass-card p-4 hover:border-white/15 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
                  <IconListDetails size={18} className="text-violet-400" />
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => { setEditItem(pl); setModalOpen(true); }} className="btn-icon w-7 h-7"><IconEdit size={13} /></button>
                  <button onClick={() => setDeleteId(pl.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10"><IconTrash size={13} /></button>
                </div>
              </div>
              <h3 className="font-semibold text-neutral-100 mb-1">{pl.name}</h3>
              {pl.description && <p className="text-xs text-neutral-600 mb-2 line-clamp-2">{pl.description}</p>}
              <div className="flex items-center gap-3 text-xs text-neutral-500">
                <span className="flex items-center gap-1"><IconVideo size={12} />{pl.videoCount} videos</span>
                <span className="flex items-center gap-1"><IconMusic size={12} />{pl.audioCount} audio</span>
                {pl.isShuffle && <span className="flex items-center gap-1 text-violet-400"><IconShuffle size={12} />Shuffle</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && <PlaylistModal open onClose={() => { setModalOpen(false); setEditItem(null); }} onSaved={handleSaved} editItem={editItem} videos={videos} />}
      <ConfirmDialog open={!!deleteId} title="Delete Playlist?" description="This will permanently delete this playlist." confirmLabel="Delete" destructive onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}

function PlaylistModal({ open, onClose, onSaved, editItem, videos }: { open: boolean; onClose: () => void; onSaved: (p: any) => void; editItem: any | null; videos: Video[]; }) {
  const [name, setName] = useState(editItem?.name || '');
  const [description, setDescription] = useState(editItem?.description || '');
  const [shuffle, setShuffle] = useState(editItem?.isShuffle || false);
  const [selectedVideos, setSelectedVideos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const isEdit = !!editItem;

  const videoList = videos.filter(v => !isAudioFile(v.filepath));
  const audioList = videos.filter(v => isAudioFile(v.filepath));

  function toggleVideo(id: string) { setSelectedVideos(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error('Name required'); return; }
    setLoading(true);
    try {
      const url = isEdit ? `/api/playlists/${editItem.id}` : '/api/playlists';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description, shuffle, videos: selectedVideos }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed'); return; }
      toast.success(isEdit ? 'Playlist updated' : 'Playlist created');
      onSaved(data.playlist);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-full max-w-lg max-h-[85vh] overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-white/[0.07]">
          <h2 className="font-display font-semibold text-neutral-100">{isEdit ? 'Edit Playlist' : 'New Playlist'}</h2>
          <button onClick={onClose} className="btn-icon w-8 h-8"><IconX size={15} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Name <span className="text-red-400">*</span></label>
            <input className="sf-input" value={name} onChange={e => setName(e.target.value)} placeholder="My Playlist" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Description</label>
            <input className="sf-input" value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={shuffle} onChange={e => setShuffle(e.target.checked)} className="w-4 h-4 rounded accent-violet-500" />
            <span className="text-sm text-neutral-300 flex items-center gap-1.5"><IconShuffle size={14} className="text-violet-400" />Shuffle playback</span>
          </label>
          {videoList.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-2">Videos</label>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {videoList.map(v => (
                  <label key={v.id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.03] cursor-pointer">
                    <input type="checkbox" checked={selectedVideos.includes(v.id)} onChange={() => toggleVideo(v.id)} className="w-4 h-4 rounded accent-violet-500" />
                    <span className="text-sm text-neutral-300 flex-1 truncate">{v.title}</span>
                    {v.duration && <span className="text-xs text-neutral-600 font-mono">{formatDuration(v.duration)}</span>}
                  </label>
                ))}
              </div>
            </div>
          )}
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
