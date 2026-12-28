'use client';

import React, { useRef, useState, useCallback } from 'react';
import { Box, Typography, Container, IconButton, Skeleton } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import Link from 'next/link';
import { EcosystemCard } from './EcosystemCard';
import { EcosystemItem } from './TabbedHero';

export default function Swimlane({ lane }: { lane: any }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeTickerIndex, setActiveTickerIndex] = useState(0);

  const scrollLeft = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: -400, behavior: 'smooth' });
  };
  const scrollRight = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: 400, behavior: 'smooth' });
  };

  const itemsToDisplay: EcosystemItem[] = lane.items && lane.items.length > 0 ? lane.items : [];

  // Event-driven sequencing for card tickers without hijacking user scroll
  const advanceToNextCard = useCallback(() => {
    setActiveTickerIndex((prev) => (prev + 1) % Math.max(1, itemsToDisplay.length));
  }, [itemsToDisplay.length]);

  const viewAllHref =
    lane.id === 'lane-missions'
      ? '/projects'
      : lane.id === 'lane-jobs'
        ? '/careers'
        : lane.id === 'lane-articles'
          ? '/learn?type=article'
          : lane.id === 'lane-livestreams'
            ? '/learn?type=livestream'
            : '/learn';

  const cardWidthSx =
    lane.id === 'lane-livestreams'
      ? { xs: 310, md: 400 }
      : lane.id === 'lane-missions'
        ? { xs: 330, md: 470 }
        : { xs: 280, md: 350 };

  return (
    <Box id={lane.id} sx={{ mb: { xs: 2.5, md: 4 }, scrollMarginTop: '120px' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 6 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: { xs: 1.5, md: 2 }, position: 'relative', zIndex: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.75 } }}>
            <Box sx={{ width: { xs: 8, md: 10 }, height: { xs: 8, md: 10 }, borderRadius: '50%', bgcolor: lane.color }} />
            <Link href={viewAllHref} style={{ textDecoration: 'none' }}>
              <Typography 
                variant="h4" 
                sx={{ fontFamily: 'var(--font-dosis)', fontWeight: 800, color: '#0f172a', fontSize: { xs: '1.15rem', md: '1.6rem' }, letterSpacing: '-0.02em', cursor: 'pointer', '&:hover': { opacity: 0.78 } }}
              >
                {lane.title}
              </Typography>
            </Link>
            {lane.totalCount > 0 && (
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontSize: '0.82rem', fontWeight: 700, color: '#64748b', display: { xs: 'none', sm: 'inline' }, fontVariantNumeric: 'tabular-nums' }}>
                {lane.totalCount}
              </Typography>
            )}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Link href={viewAllHref} style={{ textDecoration: 'none' }}>
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.85rem', color: '#475569', mr: 1, '&:hover': { color: '#0f172a' } }}>
                See all
              </Typography>
            </Link>
            <IconButton
              aria-label={`Scroll ${lane.title} left`}
              onClick={scrollLeft}
              size="small"
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                width: 34,
                height: 34,
                bgcolor: '#ffffff',
                border: '1px solid #e2e8f0',
                color: '#334155',
                '&:hover': { bgcolor: '#f8fafc', color: '#0f172a' },
              }}
            >
              <ArrowBackIosNewIcon sx={{ fontSize: '0.8rem' }} />
            </IconButton>
            <IconButton
              aria-label={`Scroll ${lane.title} right`}
              onClick={scrollRight}
              size="small"
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                width: 34,
                height: 34,
                bgcolor: '#ffffff',
                border: '1px solid #e2e8f0',
                color: '#334155',
                '&:hover': { bgcolor: '#f8fafc', color: '#0f172a' },
              }}
            >
              <ArrowForwardIosIcon sx={{ fontSize: '0.8rem' }} />
            </IconButton>
          </Box>
        </Box>
        
        {/* Scroll container */}
        <Box sx={{ position: 'relative', width: '100%', mr: 'calc(-50vw + 50%)', py: 3, my: -3 }}>
          <Box 
            ref={scrollRef}
            sx={{ 
              display: 'flex', 
              gap: 3, 
              overflowX: 'auto', 
              pt: 2,
              pb: 5,
              px: 4,
              mx: -4,
              scrollBehavior: 'smooth',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {itemsToDisplay.length > 0 ? (
              itemsToDisplay.map((item, idx) => (
                <Box key={item.id} sx={{ width: cardWidthSx, flexShrink: 0, pt: 1 }}>
                  <EcosystemCard 
                    item={item} 
                    themeColor={lane.color} 
                    isFirst={idx === 0}
                    isLast={idx === itemsToDisplay.length - 1}
                    tickerIndex={idx}
                    activeTickerIndex={activeTickerIndex}
                    variant={lane.id === 'lane-top-stories' ? 'compact' : 'default'}
                    onTickerComplete={advanceToNextCard}
                  />
                </Box>
              ))
            ) : (
              Array.from({ length: 4 }).map((_, idx) => (
                <Box key={`skel-${idx}`} sx={{ width: cardWidthSx, flexShrink: 0, pt: 1 }}>
                  <Skeleton variant="rectangular" width="100%" height={240} sx={{ borderRadius: '24px', bgcolor: 'rgba(0,0,0,0.03)' }} />
                </Box>
              ))
            )}

            {/* VIEW ALL CARD */}
            <Box 
              component={Link}
              href={viewAllHref}
              sx={{ 
                minWidth: { xs: '160px', sm: '200px' }, 
                mt: lane.id === 'lane-missions' ? '64px' : 0,
                scrollSnapAlign: 'start',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#f8fafc',
                borderRadius: '20px',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: '#334155',
                transition: 'all 0.25s ease',
                '&:hover': {
                  bgcolor: '#0f172a',
                  color: '#ffffff',
                  borderColor: '#0f172a',
                }
              }}
            >
              <ArrowForwardIosIcon sx={{ fontSize: '1.4rem', mb: 1.5 }} />
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 800, fontSize: '0.92rem' }}>
                View All {lane.totalCount ? `(${lane.totalCount})` : ''}
              </Typography>
            </Box>
            
            {/* Right padding spacer to ensure last item can scroll fully into view */}
            <Box sx={{ minWidth: { xs: '20px', md: '50vw' } }} />
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
