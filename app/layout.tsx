import type { Metadata } from 'next';
import { Source_Serif_4, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-source-serif',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Primus Audit Proof — Privacy-Preserving Smart Contract Audit Verification',
  description:
    'Generate verifiable Primus zkTLS proofs of smart contract audit status without exposing confidential reports, minor findings, or API credentials.',
  openGraph: {
    title: 'Primus Audit Proof — Privacy-Preserving Smart Contract Audit Verification',
    description:
      'Generate verifiable Primus zkTLS proofs of smart contract audit status without exposing confidential reports, minor findings, or API credentials.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Primus Audit Proof',
    description:
      'Privacy-preserving smart contract audit verification powered by Primus zkTLS.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sourceSerif.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-paper text-ink font-sans selection:bg-cobalt/15 selection:text-cobalt"
      >
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
