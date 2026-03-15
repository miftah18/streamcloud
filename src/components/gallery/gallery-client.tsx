'use client';
import { useState, useRef, useCallback } from 'react';
import {
  IconPlus, IconSearch, IconFolder, IconFolderOpen, IconTrash, IconEdit,
  IconUpload, IconVideo, IconMusic, IconLoader2, IconDotsVertical,
  IconFolderPlus, IconGridDots, IconList, IconArrowLeft, IconX, IconCheck
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { formatFileSize, formatDuration, isAudioFile } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface Video { id: string; title: string; filepath: string; thumbnailPath: string | null; fileSize: number | null; duration: number | null; format: string | null; resolution: string | null; folderId: string | null; createdAt: string | null; }
interface Folder { id: string; name: string; userId: string; createdAt: string | null; }
interface Props { initialVideos: Video[]; initialFolders: Folder[]; }

export function GalleryClient({ initialVideos, initialFolders }: Props) {
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [folders, setFolders] = useState<Folder[]>(initialFolders);
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteFolderId, setDeleteFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayedFolders = currentFolder ? [] : folders;
  const displayedVideos = videos.filter(v => {
    const inFolder = v.folderId === (currentFolder?.id || null);
    const matchSearch = !search || v.title.toLowerCase().includes(search.toLowerCase());
    return inFolder && matchSearch;
  });

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadProgress(0);
    let done = 0;
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append('file', file);
      if (currentFolder) fd.append('folderId', currentFolder.id);
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.success) {
          setVideos(prev => [data.video, ...prev]);
          toast.success(`Uploaded: ${file.name}`);
        } else toast.error(data.error || 'Upload failed');
      } catch { toast.error(`Failed: ${file.name}`); }
      done++;
      setUploadProgress(Math.round((done / files.length) * 100));
    }
    setUploading(false);
  }

  async function deleteVideo() {
    if (!deleteId) return;
    const res = await fetch('/api/videos', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ videoId: deleteId }) });
    if (res.ok) { setVideos(prev => prev.filter(v => v.id !== deleteId)); toast.success('Deleted'); }
    else toast.error('Failed to delete');
    setDeleteId(null);
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;
    const res = await fetch('/api/gallery/folders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newFolderName.trim() }) });
    const data = await res.json();
    if (data.success) { setFolders(prev => [data.folder, ...prev]); setNewFolderName(''); setShowNewFolder(false); toast.success('Folder created'); }
    else toast.error(data.error || 'Failed');
  }

  async function deleteFolder() {
    if (!deleteFolderId) return;
    const res = await fetch(`/api/gallery/folders/${deleteFolderId}`, { method: 'DELETE' });
    if (res.ok) { setFolders(prev => prev.filter(f => f.id !== deleteFolderId)); setVideos(prev => prev.filter(v => v.folderId !== deleteFolderId)); toast.success('Folder deleted'); }
    else toast.error('Failed to delete folder');
    setDeleteFolderId(null);
  }

  async function renameVideo(id: string, title: string) {
    const res = await fetch(`/api/videos/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    if (res.ok) { setVideos(prev => prev.map(v => v.id === id ? { ...v, title } : v)); toast.success('Renamed'); }
    setRenamingId(null);
  }

  const totalSize = videos.reduce((s, v) => s + (v.fileSize || 0), 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Gallery</h1>
          <p className="page-subtitle">{videos.length} files · {formatFileSize(totalSize)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowNewFolder(true)} className="btn-secondary gap-2">
            <IconFolderPlus size={15} /> New Folder
          </button>
          <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="btn-primary">
            {uploading ? <IconLoader2 size={15} className="animate-spin" /> : <IconUpload size={15} />}
            {uploading ? `${uploadProgress}%` : 'Upload'}
          </button>
          <input ref={fileInputRef} type="file" multiple accept="video/*,audio/*" className="hidden" onChange={e => handleUpload(e.target.files)} />
        </div>
      </div>

      {/* New Folder Input */}
      {showNewFolder && (
        <div className="glass-card p-4 flex items-center gap-3">
          <IconFolder size={18} className="text-violet-400 flex-shrink-0" />
          <input className="sf-input flex-1" placeholder="Folder name" value={newFolderName}
            onChange={e => setNewFolderName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') setShowNewFolder(false); }}
            autoFocus />
          <button onClick={createFolder} className="btn-icon w-8 h-8 text-emerald-400 hover:text-emerald-300"><IconCheck size={15} /></button>
          <button onClick={() => setShowNewFolder(false)} className="btn-icon w-8 h-8"><IconX size={15} /></button>
        </div>
      )}

      {/* Breadcrumb + Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {currentFolder ? (
            <>
              <button onClick={() => setCurrentFolder(null)} className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-200 transition-colors">
                <IconArrowLeft size={14} /> Gallery
              </button>
              <span className="text-neutral-700">/</span>
              <span className="text-sm font-medium text-neutral-200">{currentFolder.name}</span>
            </>
          ) : (
            <span className="text-sm text-neutral-500">All files</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input className="sf-input pl-8 h-8 text-xs w-48" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-1 bg-white/[0.04] rounded-lg p-1 border border-white/[0.07]">
            <button onClick={() => setView('grid')} className={`p-1.5 rounded ${view === 'grid' ? 'bg-violet-600 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}><IconGridDots size={14} /></button>
            <button onClick={() => setView('list')} className={`p-1.5 rounded ${view === 'list' ? 'bg-violet-600 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}><IconList size={14} /></button>
          </div>
        </div>
      </div>

      {/* Folders */}
      {displayedFolders.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {displayedFolders.map(folder => {
            const count = videos.filter(v => v.folderId === folder.id).length;
            return (
              <div key={folder.id} className="glass-card p-3.5 cursor-pointer hover:border-violet-500/30 hover:bg-violet-500/5 transition-all group relative"
                onClick={() => setCurrentFolder(folder)}>
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={e => { e.stopPropagation(); setDeleteFolderId(folder.id); }}
                    className="btn-icon w-6 h-6 text-red-400 hover:bg-red-500/15">
                    <IconTrash size={11} />
                  </button>
                </div>
                <IconFolderOpen size={28} className="text-violet-400 mb-2" />
                <p className="text-xs font-medium text-neutral-200 truncate">{folder.name}</p>
                <p className="text-[10px] text-neutral-600 mt-0.5">{count} file{count !== 1 ? 's' : ''}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Videos */}
      {displayedVideos.length === 0 && displayedFolders.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <IconVideo size={40} className="text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No files here</p>
          <p className="text-sm text-neutral-600 mt-1">Upload videos or audio files to get started</p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {displayedVideos.map(video => (
            <VideoCard key={video.id} video={video} openMenu={openMenu === video.id}
              renamingId={renamingId} renameVal={renameVal}
              onOpenMenu={() => setOpenMenu(openMenu === video.id ? null : video.id)}
              onDelete={() => { setDeleteId(video.id); setOpenMenu(null); }}
              onRename={() => { setRenamingId(video.id); setRenameVal(video.title); setOpenMenu(null); }}
              onRenameSubmit={() => renameVideo(video.id, renameVal)}
              onRenameChange={setRenameVal}
              onRenameCancel={() => setRenamingId(null)}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="sf-table">
            <thead>
              <tr><th>Name</th><th>Type</th><th>Size</th><th>Duration</th><th>Resolution</th><th></th></tr>
            </thead>
            <tbody>
              {displayedVideos.map(video => {
                const audio = isAudioFile(video.filepath);
                return (
                  <tr key={video.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        {audio ? <IconMusic size={15} className="text-purple-400" /> : <IconVideo size={15} className="text-sky-400" />}
                        {renamingId === video.id ? (
                          <input className="sf-input py-1 text-xs" value={renameVal} onChange={e => setRenameVal(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') renameVideo(video.id, renameVal); if (e.key === 'Escape') setRenamingId(null); }}
                            autoFocus onClick={e => e.stopPropagation()} />
                        ) : <span className="font-medium text-neutral-200">{video.title}</span>}
                      </div>
                    </td>
                    <td><span className="text-neutral-500 uppercase text-xs">{video.format || (audio ? 'audio' : 'video')}</span></td>
                    <td>{formatFileSize(video.fileSize)}</td>
                    <td>{formatDuration(video.duration ?? undefined)}</td>
                    <td>{video.resolution || '—'}</td>
                    <td>
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => { setRenamingId(video.id); setRenameVal(video.title); }} className="btn-icon w-7 h-7"><IconEdit size={13} /></button>
                        <button onClick={() => setDeleteId(video.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10"><IconTrash size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog open={!!deleteId} title="Delete File?" description="This will permanently delete this file from disk." confirmLabel="Delete" destructive onConfirm={deleteVideo} onCancel={() => setDeleteId(null)} />
      <ConfirmDialog open={!!deleteFolderId} title="Delete Folder?" description="This will delete the folder and all files inside it." confirmLabel="Delete" destructive onConfirm={deleteFolder} onCancel={() => setDeleteFolderId(null)} />
    </div>
  );
}

function VideoCard({ video, openMenu, renamingId, renameVal, onOpenMenu, onDelete, onRename, onRenameSubmit, onRenameChange, onRenameCancel }: any) {
  const audio = isAudioFile(video.filepath);
  return (
    <div className="glass-card group overflow-hidden hover:border-white/15 transition-all">
      <div className="aspect-video bg-black/40 relative overflow-hidden">
        {video.thumbnailPath && !audio ? (
          <img src={video.thumbnailPath} alt={video.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {audio ? <IconMusic size={28} className="text-purple-400" /> : <IconVideo size={28} className="text-sky-400" />}
          </div>
        )}
        {video.duration && (
          <span className="absolute bottom-1.5 right-1.5 text-[10px] bg-black/70 text-white px-1.5 py-0.5 rounded font-mono">
            {formatDuration(video.duration)}
          </span>
        )}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onOpenMenu} className="btn-icon w-6 h-6 bg-black/60 border-white/20"><IconDotsVertical size={12} /></button>
          {openMenu && (
            <div className="absolute right-0 top-7 z-20 w-36 glass-card py-1 shadow-xl border border-white/10 animate-fade-in">
              <button onClick={onRename} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:bg-white/5"><IconEdit size={12} /> Rename</button>
              <button onClick={onDelete} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"><IconTrash size={12} /> Delete</button>
            </div>
          )}
        </div>
      </div>
      <div className="p-2.5">
        {renamingId === video.id ? (
          <div className="flex items-center gap-1">
            <input className="sf-input py-1 text-xs flex-1" value={renameVal} onChange={e => onRenameChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') onRenameSubmit(); if (e.key === 'Escape') onRenameCancel(); }}
              autoFocus />
            <button onClick={onRenameSubmit} className="btn-icon w-6 h-6 text-emerald-400"><IconCheck size={11} /></button>
            <button onClick={onRenameCancel} className="btn-icon w-6 h-6"><IconX size={11} /></button>
          </div>
        ) : (
          <p className="text-xs font-medium text-neutral-300 truncate">{video.title}</p>
        )}
        <p className="text-[10px] text-neutral-600 mt-0.5">{formatFileSize(video.fileSize)}</p>
      </div>
    </div>
  );
}
