'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconBroadcast, IconEye, IconEyeOff, IconLoader2, IconCheck } from '@tabler/icons-react';

export default function SetupAccountPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Setup failed'); return; }
      router.push('/login?setup=1');
    } catch { setError('An error occurred'); }
    finally { setLoading(false); }
  }

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-violet-600 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/25">
          <IconBroadcast size={24} className="text-white" />
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-100">Setup StreamFlow</h1>
        <p className="text-sm text-neutral-500 mt-1">Create your administrator account</p>
      </div>
      <div className="glass-card p-6">
        {error && <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Admin Username</label>
            <input className="sf-input" placeholder="admin" value={form.username} onChange={set('username')} minLength={3} maxLength={20} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Password</label>
            <div className="relative">
              <input className="sf-input pr-10" type={showPw ? 'text' : 'password'} placeholder="Min. 8 characters" value={form.password} onChange={set('password')} minLength={8} required />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300">
                {showPw ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">Confirm Password</label>
            <input className="sf-input" type="password" placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} required />
          </div>
          <div className="pt-1 p-3 rounded-lg bg-violet-500/5 border border-violet-500/15 text-xs text-neutral-500">
            <IconCheck size={12} className="inline mr-1 text-violet-400" />
            This account will have full admin access. You can add more users from the Users panel.
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <IconLoader2 size={16} className="animate-spin" />}
            {loading ? 'Creating account…' : 'Create Admin Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
