import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Fournisseur } from '@/src/lib/store';

export const metadata: Metadata = {
  title: 'MyMeal — Qu\'est-ce qu\'on mange ?',
  description:
    'Roulette de repas healthy, marocaine : calories, cuisson airfryer / four / poêle et plafond calorique par personne.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'MyMeal',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icons/icone.svg',
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF7F0' },
    { media: '(prefers-color-scheme: dark)', color: '#17130F' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="motif min-h-dvh antialiased">
        <Fournisseur>{children}</Fournisseur>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}`,
          }}
        />
      </body>
    </html>
  );
}
