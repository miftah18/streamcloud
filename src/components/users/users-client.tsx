'use client';
import { useState } from 'react';
import {
  IconUsers, IconPlus, IconTrash, IconEdit, IconCircleFilled,
  IconSearch, IconShield, IconUser, IconLoader2, IconX, IconCheck, IconDatabase
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { formatFileSize, formatDateTime } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

interface UserRow { id: string; username: string; email: string | null; userRole: string; status: string; avatarPath: string | null; diskLimit: number; createdAt: string | null; videoCount: number; streamCount: number; diskUsed: number; liveStreams: number; }
interface Props { users: UserRow[]; currentUserId: string; }

export function UsersClient({ users: initialUsers, currentUserId }: Props) {
  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [search, setSearch] = useState('');
  const [editUser, setEditUser] = useState<UserRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = users.filter(u => !search || u.username.toLowerCase().includes(search.toLowerCase()) || (u.email || '').toLowerCase().includes(search.toLowerCase()));

  async function toggleStatus(user: UserRow) {
    if (user.id === currentUserId) { toast.error("Can't change your own status"); return; }
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const res = await fetch('/api/users/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: user.id, status: newStatus }) });
    const data = await res.json();
    if (data.success) { setUsers(p => p.map(u => u.id === user.id ? { ...u, status: newStatus } : u)); toast.success(data.message); }
    else toast.error(data.message);
  }

  async function handleDelete() {
    if (!deleteId) return;
    const res = await fetch('/api/users/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: deleteId }) });
    const data = await res.json();
    if (data.success) { setUsers(p => p.filter(u => u.id !== deleteId)); toast.success('User deleted'); }
    else toast.error(data.message);
    setDeleteId(null);
  }

  function handleSaved(user: UserRow) {
    setUsers(prev => { const e = prev.find(u => u.id === user.id); return e ? prev.map(u => u.id === user.id ? user : u) : [user, ...prev]; });
    setEditUser(null); setCreateOpen(false);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">{users.length} user{users.length !== 1 ? 's' : ''} registered</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary"><IconPlus size={16} /> Add User</button>
      </div>

      <div className="relative max-w-xs">
        <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input className="sf-input pl-8 h-9 text-xs" placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="glass-card overflow-hidden">
        <table className="sf-table">
          <thead>
            <tr><th>User</th><th>Role</th><th>Status</th><th>Storage</th><th>Activity</th><th>Joined</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map(user => (
              <tr key={user.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center flex-shrink-0 text-xs font-bold text-violet-400">
                      {user.avatarPath
                        ? <img src={user.avatarPath} className="w-8 h-8 rounded-full object-cover" alt={user.username} />
                        : user.username[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-neutral-200 text-sm">{user.username}</p>
                      {user.email && <p className="text-xs text-neutral-600">{user.email}</p>}
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 w-fit ${user.userRole === 'admin' ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20'}`}>
                    {user.userRole === 'admin' ? <IconShield size={11} /> : <IconUser size={11} />}
                    {user.userRole}
                  </span>
                </td>
                <td>
                  <button onClick={() => toggleStatus(user)} disabled={user.id === currentUserId}
                    className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1.5 transition-all hover:opacity-80 ${user.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'} disabled:cursor-default`}>
                    <IconCircleFilled size={6} />
                    {user.status}
                  </button>
                </td>
                <td>
                  <div className="text-xs text-neutral-500">
                    <p>{formatFileSize(user.diskUsed)}{user.diskLimit > 0 ? ` / ${formatFileSize(user.diskLimit)}` : ''}</p>
                    <p className="text-neutral-600">{user.videoCount} files</p>
                  </div>
                </td>
                <td>
                  <div className="text-xs text-neutral-500">
                    <p>{user.streamCount} streams</p>
                    {user.liveStreams > 0 && <p className="text-emerald-400 flex items-center gap-1"><IconCircleFilled size={6} className="animate-pulse-dot" />{user.liveStreams} live</p>}
                  </div>
                </td>
                <td><span className="text-xs text-neutral-600">{formatDateTime(user.createdAt)}</span></td>
                <td>
                  <div className="flex items-center gap-1 justify-end">
                    <button onClick={() => setEditUser(user)} className="btn-icon w-7 h-7"><IconEdit size={13} /></button>
                    {user.id !== currentUserId && (
                      <button onClick={() => setDeleteId(user.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10"><IconTrash size={13} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(editUser || createOpen) && (
        <UserModal open user={editUser} onClose={() => { setEditUser(null); setCreateOpen(false); }} onSaved={handleSaved} currentUserId={currentUserId} />
      )}
      <ConfirmDialog open={!!deleteId} title="Delete User?" description="This will permanently delete the user and all their data." confirmLabel="Delete" destructive onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}

function UserModal({ open, user, onClose, onSaved, currentUserId }: { open: boolean; user: any | null; onClose: () => void; onSaved: (u: any) => void; currentUserId: string; }) {
  const isEdit = !!user;
  const [form, setForm] = useState({ username: user?.username || '', password: '', role: user?.userRole || 'member', status: user?.status || 'active', diskLimit: user?.diskLimit ? String(user.diskLimit / 1073741824) : '0' });
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.username.trim()) { toast.error('Username required'); return; }
    if (!isEdit && !form.password) { toast.error('Password required'); return; }
    setLoading(true);
    try {
      const url = isEdit ? '/api/users/update' : '/api/users/create';
      const body: any = { username: form.username, role: form.role, status: form.status, diskLimit: Math.round(Number(form.diskLimit) * 1073741824) };
      if (isEdit) body.userId = user.id;
      if (form.password) body.password = form.password;
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.success) { toast.error(data.message || 'Failed'); return; }
      toast.success(isEdit ? 'User updated' : 'User created');
      onSaved({ ...user, ...body, id: data.userId || user?.id, diskLimit: body.diskLimit });
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-white/[0.07]">
          <h2 className="font-display font-semibold text-neutral-100">{isEdit ? 'Edit User' : 'Create User'}</h2>
          <button onClick={onClose} className="btn-icon w-8 h-8"><IconX size={15} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Username</label>
              <input className="sf-input" value={form.username} onChange={set('username')} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Password {isEdit && <span className="text-neutral-600">(leave blank)</span>}</label>
              <input className="sf-input" type="password" value={form.password} onChange={set('password')} placeholder={isEdit ? '••••••••' : 'Required'} required={!isEdit} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Role</label>
              <select className="sf-input" value={form.role} onChange={set('role')} disabled={isEdit && user?.id === currentUserId}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Status</label>
              <select className="sf-input" value={form.status} onChange={set('status')} disabled={isEdit && user?.id === currentUserId}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Disk Limit (GB) <span className="text-neutral-600">— 0 = unlimited</span>
            </label>
            <div className="relative">
              <IconDatabase size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input className="sf-input pl-8" type="number" min="0" step="1" value={form.diskLimit} onChange={set('diskLimit')} />
            </div>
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
