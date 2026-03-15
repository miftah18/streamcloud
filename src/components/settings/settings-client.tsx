'use client';
import { useState } from 'react';
import {
  IconUser, IconLock, IconBrandYoutube, IconCloud, IconSettings,
  IconLoader2, IconCheck, IconX, IconEye, IconEyeOff, IconLink,
  IconTrash, IconStar, IconShield
} from '@tabler/icons-react';
import { toast } from 'sonner';

interface Channel { id: string; channelId: string; channelName: string; channelThumbnail: string | null; subscriberCount: string | null; isDefault: boolean; }
interface Props {
  user: { id: string; username: string; email: string; avatarPath: string; userRole: string; diskLimit: number; hasYoutubeCredentials: boolean; gdriveApiKey: string; };
  youtubeChannels: Channel[];
  isAdmin: boolean;
  appSettings: Record<string, string>;
}

type Tab = 'profile' | 'security' | 'youtube' | 'integrations';

export function SettingsClient({ user, youtubeChannels: initialChannels, isAdmin, appSettings }: Props) {
  const [tab, setTab] = useState<Tab>('profile');
  const [channels, setChannels] = useState<Channel[]>(initialChannels);

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'profile', label: 'Profile', icon: IconUser },
    { id: 'security', label: 'Security', icon: IconLock },
    { id: 'youtube', label: 'YouTube', icon: IconBrandYoutube },
    { id: 'integrations', label: 'Integrations', icon: IconCloud },
  ];

  return (
    <div className="space-y-5 animate-fade-in max-w-3xl">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your account and integrations</p>
      </div>

      {/* Tab nav */}
      <div className="flex items-center gap-1 bg-white/[0.04] rounded-xl p-1 border border-white/[0.07] w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === id ? 'bg-violet-600 text-white shadow' : 'text-neutral-500 hover:text-neutral-300'}`}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'profile' && <ProfileTab user={user} />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'youtube' && <YoutubeTab user={user} channels={channels} setChannels={setChannels} />}
      {tab === 'integrations' && <IntegrationsTab user={user} />}
    </div>
  );
}

function ProfileTab({ user }: { user: any }) {
  const [username, setUsername] = useState(user.username);
  const [loading, setLoading] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/settings/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (data.success) toast.success('Profile updated');
      else toast.error(data.error || 'Failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <div>
        <h3 className="font-display font-semibold text-neutral-100 mb-1">Profile Information</h3>
        <p className="text-sm text-neutral-500">Update your account display name</p>
      </div>
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-2xl font-bold text-violet-400 overflow-hidden">
          {user.avatarPath
            ? <img src={user.avatarPath} className="w-full h-full object-cover" alt={user.username} />
            : user.username[0].toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-medium text-neutral-200">{user.username}</p>
          <p className="text-xs text-neutral-500 capitalize">{user.userRole}</p>
        </div>
      </div>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">Username</label>
          <input className="sf-input max-w-sm" value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={20} required />
          <p className="text-xs text-neutral-600 mt-1">3–20 characters, letters/numbers/underscore only</p>
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading && <IconLoader2 size={14} className="animate-spin" />}
          Save Changes
        </button>
      </form>
    </div>
  );
}

function SecurityTab() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (form.newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/settings/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const data = await res.json();
      if (data.success) { toast.success('Password changed'); setForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); }
      else toast.error(data.error || 'Failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <div>
        <h3 className="font-display font-semibold text-neutral-100 mb-1">Change Password</h3>
        <p className="text-sm text-neutral-500">Use a strong password with uppercase, lowercase, and numbers</p>
      </div>
      <form onSubmit={handleSave} className="space-y-4 max-w-sm">
        {[
          { k: 'currentPassword', label: 'Current Password' },
          { k: 'newPassword', label: 'New Password' },
          { k: 'confirmPassword', label: 'Confirm New Password' },
        ].map(({ k, label }) => (
          <div key={k}>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">{label}</label>
            <div className="relative">
              <input className="sf-input pr-10" type={showPw ? 'text' : 'password'}
                value={(form as any)[k]} onChange={set(k)} required />
              {k === 'currentPassword' && (
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300">
                  {showPw ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                </button>
              )}
            </div>
          </div>
        ))}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading && <IconLoader2 size={14} className="animate-spin" />}
          Change Password
        </button>
      </form>
    </div>
  );
}

function YoutubeTab({ user, channels, setChannels }: { user: any; channels: Channel[]; setChannels: any }) {
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [loading, setLoading] = useState(false);

  async function saveCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/settings/youtube-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, clientSecret }),
      });
      const data = await res.json();
      if (data.success) { toast.success('Credentials saved'); setClientId(''); setClientSecret(''); }
      else toast.error(data.error || 'Failed');
    } finally { setLoading(false); }
  }

  async function setDefault(channelId: string) {
    await fetch(`/api/settings/youtube-channels/${channelId}/default`, { method: 'POST' });
    setChannels((prev: Channel[]) => prev.map(c => ({ ...c, isDefault: c.id === channelId })));
    toast.success('Default channel updated');
  }

  async function disconnectChannel(channelId: string) {
    await fetch(`/api/settings/youtube-channels/${channelId}`, { method: 'DELETE' });
    setChannels((prev: Channel[]) => prev.filter(c => c.id !== channelId));
    toast.success('Channel disconnected');
  }

  return (
    <div className="space-y-4">
      {/* Connected channels */}
      {channels.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="font-display font-semibold text-neutral-100 mb-4">Connected Channels</h3>
          <div className="space-y-3">
            {channels.map(ch => (
              <div key={ch.id} className="flex items-center gap-3 p-3 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                {ch.channelThumbnail
                  ? <img src={ch.channelThumbnail} className="w-10 h-10 rounded-full" alt={ch.channelName} />
                  : <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"><IconBrandYoutube size={18} className="text-red-400" /></div>}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-200">{ch.channelName}</p>
                  <p className="text-xs text-neutral-600">{ch.subscriberCount ? `${Number(ch.subscriberCount).toLocaleString()} subscribers` : 'YouTube Channel'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {ch.isDefault
                    ? <span className="text-xs text-amber-400 flex items-center gap-1"><IconStar size={12} />Default</span>
                    : <button onClick={() => setDefault(ch.id)} className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">Set default</button>}
                  <button onClick={() => disconnectChannel(ch.id)} className="btn-icon w-7 h-7 text-red-400 hover:bg-red-500/10"><IconTrash size={13} /></button>
                </div>
              </div>
            ))}
          </div>
          <a href="/auth/youtube" className="btn-secondary mt-3 text-sm inline-flex items-center gap-2">
            <IconLink size={14} /> Connect Another Channel
          </a>
        </div>
      )}

      {/* API Credentials */}
      <div className="glass-card p-5">
        <h3 className="font-display font-semibold text-neutral-100 mb-1">YouTube API Credentials</h3>
        <p className="text-sm text-neutral-500 mb-4">Required for YouTube Live integration via OAuth2</p>
        {user.hasYoutubeCredentials && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
            <IconCheck size={14} /> API credentials configured
          </div>
        )}
        {channels.length === 0 && !user.hasYoutubeCredentials && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
            Save credentials first, then connect your channel
          </div>
        )}
        <form onSubmit={saveCredentials} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Client ID</label>
            <input className="sf-input" placeholder="xxxxxxxx.apps.googleusercontent.com" value={clientId} onChange={e => setClientId(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Client Secret</label>
            <input className="sf-input" type="password" placeholder={user.hasYoutubeCredentials ? '••••••••••••••••' : 'Enter client secret'} value={clientSecret} onChange={e => setClientSecret(e.target.value)} required />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading && <IconLoader2 size={14} className="animate-spin" />}
              Save Credentials
            </button>
            {user.hasYoutubeCredentials && channels.length === 0 && (
              <a href="/auth/youtube" className="btn-secondary text-sm inline-flex items-center gap-2">
                <IconBrandYoutube size={14} /> Connect YouTube
              </a>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function IntegrationsTab({ user }: { user: any }) {
  const [apiKey, setApiKey] = useState(user.gdriveApiKey ? '••••••••••••' : '');
  const [loading, setLoading] = useState(false);

  async function saveGdrive(e: React.FormEvent) {
    e.preventDefault();
    if (apiKey.includes('•')) { toast.info('No changes to save'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/settings/gdrive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();
      if (data.success) toast.success('Google Drive API key saved');
      else toast.error(data.error || 'Failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <div>
        <h3 className="font-display font-semibold text-neutral-100 mb-1">Google Drive</h3>
        <p className="text-sm text-neutral-500">Import videos directly from Google Drive using an API key</p>
      </div>
      <form onSubmit={saveGdrive} className="space-y-4 max-w-sm">
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Google Drive API Key
            {user.gdriveApiKey && <span className="ml-2 text-xs text-emerald-400">(configured)</span>}
          </label>
          <input className="sf-input" placeholder="AIzaSy..." value={apiKey}
            onChange={e => setApiKey(e.target.value)} onFocus={() => { if (apiKey.includes('•')) setApiKey(''); }} required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading && <IconLoader2 size={14} className="animate-spin" />}
          Save API Key
        </button>
      </form>
    </div>
  );
}
