'use client';
import { useEffect, useState } from 'react';
import { IconX, IconLoader2, IconEye, IconEyeOff } from '@tabler/icons-react';
import { toast } from 'sonner';
import { detectPlatform } from '@/lib/utils';

interface Video { id: string; title: string; duration: number | null; }
interface Playlist { id: string; name: string; }
interface Props {
  open: boolean; onClose: () => void; onSaved: (s: any) => void;
  editStream: any | null; videos: Video[]; playlists: Playlist[];
}

const PLATFORMS = ['YouTube','Facebook','Twitch','TikTok','Instagram','Shopee Live','Restream.io','Custom RTMP'];
const RESOLUTIONS = ['1920x1080','1280x720','854x480','640x360'];
const FPS_OPTIONS = [24,30,60];
const BITRATES = [1000,1500,2500,4000,6000,8000];

export function StreamModal({ open, onClose, onSaved, editStream, videos, playlists }: Props) {
  const isEdit = !!editStream;
  const [loading, setLoading] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [form, setForm] = useState({
    title: '', rtmpUrl: '', streamKey: '', videoId: '',
    bitrate: 2500, resolution: '1280x720', fps: 30,
    orientation: 'horizontal', loopVideo: true, scheduleStartTime: '', scheduleEndTime: '',
  });

  useEffect(() => {
    if (!open) return;
    if (editStream) {
      setForm({
        title: editStream.title || '',
        rtmpUrl: editStream.rtmpUrl || '',
        streamKey: editStream.streamKey || '',
        videoId: editStream.videoId || '',
        bitrate: editStream.bitrate || 2500,
        resolution: editStream.resolution || '1280x720',
        fps: editStream.fps || 30,
        orientation: editStream.orientation || 'horizontal',
        loopVideo: editStream.loopVideo !== false,
        scheduleStartTime: editStream.scheduleTime ? editStream.scheduleTime.slice(0, 16) : '',
        scheduleEndTime: editStream.endTime ? editStream.endTime.slice(0, 16) : '',
      });
    } else {
      setForm({ title: '', rtmpUrl: '', streamKey: '', videoId: '', bitrate: 2500, resolution: '1280x720', fps: 30, orientation: 'horizontal', loopVideo: true, scheduleStartTime: '', scheduleEndTime: '' });
    }
  }, [open, editStream]);

  function set(k: string) { return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value })); }
  function setN(k: string) { return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: Number(e.target.value) })); }

  const detectedPlatform = form.rtmpUrl ? detectPlatform(form.rtmpUrl).platform : '';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.rtmpUrl.trim()) { toast.error('RTMP URL is required'); return; }
    if (!form.streamKey.trim()) { toast.error('Stream key is required'); return; }
    setLoading(true);
    try {
      const url = isEdit ? `/api/streams/${editStream.id}` : '/api/streams';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, videoId: form.videoId || null,
          scheduleStartTime: form.scheduleStartTime || null,
          scheduleEndTime: form.scheduleEndTime || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed'); return; }
      toast.success(isEdit ? 'Stream updated' : 'Stream created');
      onSaved(data.stream);
    } finally { setLoading(false); }
  }

  if (!open) return null;

  const allContent = [
    ...videos.map(v => ({ id: v.id, label: v.title, type: 'video' })),
    ...playlists.map(p => ({ id: p.id, label: p.name, type: 'playlist' })),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-full max-w-xl max-h-[90vh] overflow-y-auto animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/[0.07]">
          <h2 className="font-display font-semibold text-neutral-100">{isEdit ? 'Edit Stream' : 'Create Stream'}</h2>
          <button onClick={onClose} className="btn-icon w-8 h-8"><IconX size={15} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Stream Title <span className="text-red-400">*</span></label>
            <input className="sf-input" placeholder="My Awesome Stream" value={form.title} onChange={set('title')} required />
          </div>

          {/* RTMP URL */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-neutral-400">RTMP URL <span className="text-red-400">*</span></label>
              {detectedPlatform && (
                <span className="text-xs text-violet-400">{detectedPlatform} detected</span>
              )}
            </div>
            <input className="sf-input" placeholder="rtmp://a.rtmp.youtube.com/live2" value={form.rtmpUrl} onChange={set('rtmpUrl')} required />
          </div>

          {/* Stream Key */}
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Stream Key <span className="text-red-400">*</span></label>
            <div className="relative">
              <input className="sf-input pr-10" type={showKey ? 'text' : 'password'} placeholder="xxxx-xxxx-xxxx-xxxx" value={form.streamKey} onChange={set('streamKey')} required />
              <button type="button" onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300">
                {showKey ? <IconEyeOff size={15} /> : <IconEye size={15} />}
              </button>
            </div>
          </div>

          {/* Video/Playlist */}
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Content (Video / Playlist)</label>
            <select className="sf-input" value={form.videoId} onChange={set('videoId')}>
              <option value="">— Select content —</option>
              <optgroup label="Videos">
                {videos.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
              </optgroup>
              <optgroup label="Playlists">
                {playlists.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </optgroup>
            </select>
          </div>

          {/* Quality settings */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Resolution</label>
              <select className="sf-input" value={form.resolution} onChange={set('resolution')}>
                {RESOLUTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">FPS</label>
              <select className="sf-input" value={form.fps} onChange={setN('fps')}>
                {FPS_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Bitrate (kbps)</label>
              <select className="sf-input" value={form.bitrate} onChange={setN('bitrate')}>
                {BITRATES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          {/* Loop + Orientation */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.loopVideo} onChange={e => setForm(f => ({ ...f, loopVideo: e.target.checked }))}
                className="w-4 h-4 rounded border-white/20 bg-white/5 accent-violet-500" />
              <span className="text-sm text-neutral-300">Loop video</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500">Orientation:</span>
              {['horizontal','vertical'].map(o => (
                <button key={o} type="button"
                  onClick={() => setForm(f => ({ ...f, orientation: o }))}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${form.orientation === o ? 'bg-violet-600 text-white' : 'bg-white/5 text-neutral-400 hover:text-neutral-200'}`}
                >{o}</button>
              ))}
            </div>
          </div>

          {/* Schedule */}
          <div className="p-3.5 bg-white/[0.03] rounded-lg border border-white/[0.07] space-y-3">
            <p className="text-xs font-medium text-neutral-400">Schedule (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-neutral-500 mb-1">Start Time</label>
                <input type="datetime-local" className="sf-input text-xs" value={form.scheduleStartTime} onChange={set('scheduleStartTime')} />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">End Time</label>
                <input type="datetime-local" className="sf-input text-xs" value={form.scheduleEndTime} onChange={set('scheduleEndTime')} />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.07]">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading && <IconLoader2 size={15} className="animate-spin" />}
              {loading ? 'Saving…' : isEdit ? 'Update Stream' : 'Create Stream'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
