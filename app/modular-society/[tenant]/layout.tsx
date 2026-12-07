import React from 'react';
import type { Metadata } from 'next';
import { SocietyProvider } from '@/context/SocietyContext';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { WikiProvider } from '@/app/components/providers/WikiProvider';
import { WikiDrawer } from '@/app/components/ui/WikiDrawer';
import LivelyLoadingScreen from '@/components/LivelyLoadingScreen';
import { resolveDomainSeoContext } from '@/lib/seo/schema';

import { ClipNoteProvider } from '@/context/ClipNoteContext';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant } = await params;
  const ctx = resolveDomainSeoContext(
    tenant?.includes('energy') ? 'energynerve.org' : 'foodnerve.org'
  );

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

export default async function SocietyRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const tenantId = tenant?.includes('energy') ? 'energy' : 'food';

  return (
    <>
        <ThemeRegistry initialTenant={tenantId}>
          <React.Suspense fallback={<LivelyLoadingScreen />}>
            <SocietyProvider>
              <WikiProvider>
                <ClipNoteProvider tenantId={tenantId}>
                  {children}
                  <WikiDrawer />
                </ClipNoteProvider>
              </WikiProvider>
            </SocietyProvider>
          </React.Suspense>
        </ThemeRegistry>
    </>
  );
}
