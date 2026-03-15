import Link from 'next/link';
import { IconArrowLeft } from '@tabler/icons-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#070710] flex items-center justify-center">
      <div className="text-center">
        <p className="text-8xl font-display font-black gradient-text mb-4">404</p>
        <h1 className="text-2xl font-display font-bold text-neutral-100 mb-2">Page not found</h1>
        <p className="text-neutral-500 mb-8">The page you're looking for doesn't exist.</p>
        <Link href="/dashboard" className="btn-primary inline-flex">
          <IconArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
