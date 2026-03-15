'use client';
import { signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { IconLogout, IconBell, IconSearch } from '@tabler/icons-react';
import { useState } from 'react';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/streams': 'Streams',
  '/gallery': 'Gallery',
  '/playlists': 'Playlists',
  '/rotations': 'Rotations',
  '/history': 'History',
  '/settings': 'Settings',
  '/users': 'User Management',
};

interface TopBarProps {
  user: { username: string; role: string; image?: string | null };
}

export function TopBar({ user }: TopBarProps) {
  const pathname = usePathname();
  const title = Object.entries(pageTitles).find(([k]) => pathname === k || (k !== '/dashboard' && pathname.startsWith(k)))?.[1] || 'StreamFlow';

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-white/[0.06] bg-[#070710]/80 backdrop-blur-sm flex-shrink-0">
      <div>
        <h2 className="font-display font-semibold text-neutral-100">{title}</h2>
      </div>

      <div className="flex items-center gap-2">
        <button className="btn-icon">
          <IconBell size={16} />
        </button>
        <div className="w-px h-5 bg-white/8 mx-1" />
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="btn-icon text-neutral-500 hover:text-red-400"
          title="Sign out"
        >
          <IconLogout size={16} />
        </button>
      </div>
    </header>
  );
}
