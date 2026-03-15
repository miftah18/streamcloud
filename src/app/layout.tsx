import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Toaster } from 'sonner';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'StreamFlow', template: '%s | StreamFlow' },
  description: 'Professional multi-user live streaming management platform',
  icons: { icon: '/favicon.ico' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${inter.variable} ${outfit.variable} font-sans antialiased bg-[#0a0a0f] text-neutral-100`}>
        <Providers>
          {children}
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'hsl(240 10% 12%)',
                border: '1px solid hsl(240 10% 20%)',
                color: 'hsl(0 0% 95%)',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
