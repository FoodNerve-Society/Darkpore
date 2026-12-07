import type { Metadata } from 'next';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { headers } from 'next/headers';
import { resolveDomainSeoContext } from '@/lib/seo/schema';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import EmailCaptureModal from './components/EmailCaptureModal';

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const ctx = resolveDomainSeoContext(headersList.get('host'));

  return {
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
}

export default async function InnovationsLayout({ children }: { children: React.ReactNode }) {
  // 2. Fetch Tenant Data
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const tenantId = rawTenantId.includes('energy') ? 'energy' : 'food';

  return (
    <>
        <ThemeRegistry initialTenant={tenantId}>
          <Navbar />
          {children}
          <Footer />
          <EmailCaptureModal />
        </ThemeRegistry>
    </>
  );
}
