import type { Metadata } from 'next';
import { resolveDomainSeoContext } from '@/lib/seo/schema';
import DarkporeProShell from './components/DarkporeProShell';

const ctx = resolveDomainSeoContext('darkpore.com');

export const metadata: Metadata = {
  metadataBase: new URL(ctx.baseUrl),
  title: {
    default: ctx.siteName,
    template: `%s | ${ctx.siteName}`,
  },
  description: ctx.description,
  icons: {
    icon: ctx.faviconUrl,
  },
  alternates: {
    types: {
      'application/rss+xml': `${ctx.baseUrl}/feed.xml`,
    },
  },
  openGraph: {
    siteName: ctx.siteName,
    title: ctx.siteName,
    description: ctx.description,
    url: ctx.baseUrl,
    type: 'website',
  },
};

export default function DarkporeLayout({ children }: { children: React.ReactNode }) {
  return <DarkporeProShell>{children}</DarkporeProShell>;
}
