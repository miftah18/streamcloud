'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  IconBroadcast, IconLayoutDashboard, IconVideo, IconListDetails,
  IconHistory, IconSettings, IconUsers, IconRepeat, IconChevronLeft,
  IconChevronRight,
} from '@tabler/icons-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', icon: IconLayoutDashboard, label: 'Dashboard' },
  { href: '/streams', icon: IconBroadcast, label: 'Streams' },
  { href: '/gallery', icon: IconVideo, label: 'Gallery' },
  { href: '/playlists', icon: IconListDetails, label: 'Playlists' },
  { href: '/rotations', icon: IconRepeat, label: 'Rotations' },
  { href: '/history', icon: IconHistory, label: 'History' },
];

const adminItems = [
  { href: '/users', icon: IconUsers, label: 'Users' },
  { href: '/settings', icon: IconSettings, label: 'Settings' },
];

interface SidebarProps {
  user: { id: string; name?: string | null; role: string; username: string; image?: string | null };
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'relative flex flex-col border-r border-white/[0.06] bg-[#070710] transition-all duration-300',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-16 px-4 border-b border-white/[0.06]', collapsed ? 'justify-center' : 'gap-3')}>
        <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-500/20">
          <IconBroadcast size={16} className="text-white" />
        </div>
        {!collapsed && (
          <span className="font-display font-bold text-neutral-100 tracking-tight">StreamFlow</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto no-scrollbar pt-3">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link key={href} href={href}
              className={cn('sidebar-item', active && 'active', collapsed && 'justify-center px-0')}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}

        {user.role === 'admin' && (
          <>
            <div className={cn('pt-3 pb-1', collapsed ? 'px-0' : 'px-3')}>
              {!collapsed && <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-600">Admin</span>}
              {collapsed && <div className="h-px bg-white/5 mx-1" />}
            </div>
            {adminItems.map(({ href, icon: Icon, label }) => {
              const active = pathname === href || pathname.startsWith(href);
              return (
                <Link key={href} href={href}
                  className={cn('sidebar-item', active && 'active', collapsed && 'justify-center px-0')}
                  title={collapsed ? label : undefined}
                >
                  <Icon size={18} className="flex-shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User info */}
      {!collapsed && (
        <div className="p-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-white/[0.03]">
            <div className="w-7 h-7 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
              {user.image ? (
                <img src={user.image} alt={user.username} className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-violet-400">{user.username[0].toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-neutral-200 truncate">{user.username}</p>
              <p className="text-[10px] text-neutral-600 capitalize">{user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[#0d0d18] border border-white/10 flex items-center justify-center text-neutral-500 hover:text-neutral-300 transition-colors z-10"
      >
        {collapsed ? <IconChevronRight size={12} /> : <IconChevronLeft size={12} />}
      </button>
    </aside>
  );
}
