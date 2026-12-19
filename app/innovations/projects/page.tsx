import React from 'react';
import type { Metadata } from 'next';
import { Box, Container, Typography, Grid, Card, Button, Chip } from '@mui/material';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getTenantConfig } from '@/lib/cms';
import { prisma } from '@/lib/db/client';
import BooksAndProjectsView from '@/components/books/BooksAndProjectsView';
import {
  getPublicBooksAndProjects,
  type BookOrProjectRecord,
} from '@/lib/actions/booksAndProjects';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const isEnergy = rawTenantId.includes('energy');

  if (isEnergy) {
    return {
      title: 'Projects',
      description: 'Active energy infrastructure deployments and community initiatives.',
    };
  }

  const description =
    'Explore FoodNerve primary-source books, community initiatives, innovations, and ventures built in the open.';

  return {
    title: 'Books & Projects',
    description,
    openGraph: {
      title: 'Books & Projects | FoodNerve',
      description,
      url: 'https://foodnerve.com/projects',
      siteName: 'FoodNerve',
      type: 'website',
      images: [
        {
          url: '/images/writers-og-1200x630.jpg',
          width: 1200,
          height: 630,
          alt: 'FoodNerve Books & Projects',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Books & Projects | FoodNerve',
      description,
      images: ['/images/writers-og-1200x630.jpg'],
    },
  };
}

interface EnergyProjectView {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  tractionMetric: string | null;
  originTag: string | null;
  subcategory: string | null;
}

export default async function BooksAndProjectsPage() {
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const tenantId = rawTenantId.includes('energy') ? 'energy' : 'food';

  // FoodNerve: Daylight Editorial Prestige backed 100% by live Turso DB records (zero static fallback)
  if (tenantId !== 'energy') {
    let items: BookOrProjectRecord[] = [];
    try {
      items = await getPublicBooksAndProjects();
    } catch (error) {
      console.error('SERVER LOG - Failed to fetch FoodNerve Books & Projects:', error);
    }

    return <BooksAndProjectsView mode="all" items={items} />;
  }

  // EnergyNerve tenant preserved separately
  const tenant = getTenantConfig('energy');
  let energyDeployments: EnergyProjectView[] = [];
  try {
    const dbRows = await prisma.campaign.findMany({
      where: { status: 'active_deployment' },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        tractionMetric: true,
        originTag: true,
        subcategory: true,
      },
    });
    energyDeployments = dbRows;
  } catch (error) {
    console.error('SERVER LOG - Failed to fetch EnergyNerve deployments:', error);
  }

  const projectsToRender: EnergyProjectView[] =
    energyDeployments.length > 0
      ? energyDeployments
      : tenant.com.homepage.showcaseProjects.map((p, idx) => ({
          id: String(idx),
          title: p.title,
          description: p.desc,
          imageUrl: p.imageUrl,
          tractionMetric: 'Active Operations',
          originTag: 'Core Deployment',
          subcategory: 'INNOVATION',
        }));

  return (
    <Box sx={{ bgcolor: '#000', minHeight: '100vh' }}>
      <Box
        sx={{
          position: 'relative',
          bgcolor: '#050505',
          color: 'white',
          pt: { xs: 15, md: 17 },
          pb: { xs: 12, md: 16 },
          overflow: 'hidden',
        }}
      >
        <Container maxWidth="md" sx={{ position: 'relative', zIndex: 2 }}>
          <Typography
            variant="h2"
            sx={{
              fontWeight: 900,
              mb: 4,
              lineHeight: 1.15,
              fontSize: { xs: '2rem', md: '3.2rem' },
              color: '#fff',
            }}
          >
            Active Energy Deployments
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255,255,255,0.65)',
              lineHeight: 1.8,
              fontWeight: 400,
              maxWidth: 680,
              fontSize: { xs: '1rem', md: '1.15rem' },
            }}
          >
            Explore active energy infrastructure builds and community deployments across {tenant.name}.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ pb: 12 }}>
        <Grid container spacing={4}>
          {projectsToRender.map((project, idx) => (
            <Grid size={{ xs: 12, md: 6 }} key={project.id || idx}>
              <Card
                sx={{
                  bgcolor: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px',
                  p: 4,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Box>
                  <Chip
                    label={project.subcategory || project.originTag || 'Deployment'}
                    size="small"
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.08)',
                      color: 'primary.main',
                      fontWeight: 700,
                      mb: 2,
                    }}
                  />
                  <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', mb: 2 }}>
                    {project.title}
                  </Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.65)', lineHeight: 1.7, mb: 3 }}>
                    {project.description}
                  </Typography>
                </Box>
                <Button
                  component={Link}
                  href={`/projects/${project.id}`}
                  variant="contained"
                  sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700 }}
                >
                  View project
                </Button>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
