
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { ToastProvider } from '@/components/toast';
import { RegisterSW } from '@/components/RegisterSW';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'GharSaaman Studio – design your home, then shop it',
    template: '%s · GharSaaman Studio',
  },
  description:
    'AI interior design from your floor plan or room photo, a 2D/3D room editor, and a marketplace for every item in the design.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    title: 'GharSaaman',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#173D2B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>

      <body className="min-h-screen">
        <ToastProvider>
          <Header />
          <main className="pb-20 sm:pb-0">{children}</main>
          <MobileNav />
        </ToastProvider>

        <RegisterSW />
      </body>
    </html>
  );
}
