'use client';

import React, { useState } from 'react';
import { Box, Typography, Card, Chip, CardMedia, Avatar, keyframes } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { AnimatePresence, motion } from 'framer-motion';
import { EcosystemItem } from './TabbedHero';
import { useRouter } from 'next/navigation';
import {
  FLAGSHIP_BOOK_SLIDES,
  resolveBookPresentation,
  useBookTypewriter,
} from '@/components/books/useBookTypewriter';
import { getBookReleaseStage } from '@/components/books/bookStageHelpers';

type BookEcosystemItem = EcosystemItem & {
  status?: string;
  launchDate?: string | null;
};

interface EcosystemCardProps {
  item: EcosystemItem;
  themeColor: string;
  hideTags?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  tickerIndex?: number;
  activeTickerIndex?: number;
  variant?: 'default' | 'compact';
  /** Called when this card's ticker tape finishes one full scroll */
  onTickerComplete?: () => void;
}

const pulseAnimation = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); }
  70% { box-shadow: 0 0 0 10px rgba(220, 38, 38, 0); }
  100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
`;

function CompactProtrudingBookCard({
  item,
  onNavigate,
}: {
  item: EcosystemItem;
  onNavigate: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const bookItem = item as BookEcosystemItem;
  const shortCoverTitle = String(item.title || 'FoodNerve').split(':')[0].trim();
  const slugFromLink = String(item.link || '').split('/').pop() || item.slug || '';
  const presentation = resolveBookPresentation(slugFromLink, item.title, item.thumbnailUrl);
  const theme = presentation.theme;
  const bookCoverUrl = presentation.coverUrl;
  const slides = presentation.slides || FLAGSHIP_BOOK_SLIDES;
  const isPlanning = bookItem.status === 'planning';
  const stageInfo = getBookReleaseStage({
    status: bookItem.status || 'active_deployment',
    launchDate: bookItem.launchDate ?? null,
  });

  const { slideIndex, activeSlide } = useBookTypewriter(slides, isHovered);

  return (
    <Box
      onClick={onNavigate}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onNavigate();
        }
      }}
      aria-label={`Open ${item.title}`}
      sx={{
        height: '100%',
        pt: '64px',
        display: 'flex',
        alignItems: 'flex-end',
        cursor: 'pointer',
        outline: 'none',
        '&:focus-visible .mini-flagship-bar': {
          outline: `2px solid ${theme.accent}`,
          outlineOffset: 3,
        },
      }}
    >
      {/* Smaller themed version of the /projects protruding-top card */}
      <Box
        className="mini-flagship-bar"
        sx={{
          position: 'relative',
          width: '100%',
          minHeight: 184,
          borderRadius: '26px',
          background: theme.barGradient,
          border: isHovered ? `1px solid ${theme.hoverBorder}` : `1px solid ${theme.border}`,
          boxShadow: isHovered
            ? theme.hoverShadow
            : '0 14px 30px -14px rgba(15, 23, 42, 0.34)',
          px: 2.25,
          py: 2.25,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 2.25,
          overflow: 'visible',
          transition: 'border-color 0.25s ease, box-shadow 0.35s ease',
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: theme.glowGradient,
            }}
          />
        </Box>

        {/* Mini soft-cover book anchored INSIDE the bottom edge and rising out the top */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            flexShrink: 0,
            width: 132,
            height: 176,
            mt: '-56px',
            mb: 0,
            borderRadius: '3px 12px 12px 3px',
            background: bookCoverUrl ? theme.coverBase : theme.barGradient,
            border: bookCoverUrl
              ? '1px solid rgba(255, 245, 232, 0.18)'
              : '1px solid rgba(255, 255, 255, 0.22)',
            boxShadow: '0 18px 34px -12px rgba(0, 0, 0, 0.6)',
            p: 1.4,
            pl: 2.1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
            transform: isHovered ? 'translateY(-4px)' : 'none',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {bookCoverUrl ? (
            <>
              <Box
                component="img"
                src={bookCoverUrl}
                alt={shortCoverTitle}
                sx={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: presentation.coverObjectPosition,
                  display: 'block',
                }}
              />
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background: theme.coverScrim,
                }}
              />
            </>
          ) : (
            <Box
              aria-hidden="true"
              sx={{
                position: 'absolute',
                inset: 0,
                background: theme.glowGradient,
              }}
            />
          )}
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 9,
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.16) 75%, rgba(255,255,255,0.08) 100%)',
              zIndex: 2,
            }}
          />
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              left: 9,
              top: 0,
              bottom: 0,
              width: '1px',
              bgcolor: 'rgba(255,255,255,0.22)',
              zIndex: 2,
            }}
          />

          <Box sx={{ position: 'relative', zIndex: 3 }}>
            {!bookCoverUrl && (
              <Typography
                sx={{
                  fontSize: '0.46rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: theme.accentSoft,
                  mb: 0.35,
                }}
              >
                FoodNerve Press
              </Typography>
            )}
            <Typography
              sx={{
                fontFamily: 'var(--font-source-serif), Georgia, serif',
                fontSize: '0.88rem',
                fontWeight: 500,
                lineHeight: 1.12,
                letterSpacing: '-0.015em',
                color: theme.ink,
                textShadow: '0 1px 10px rgba(0, 0, 0, 0.5)',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {shortCoverTitle}
            </Typography>
          </Box>

          <Typography
            sx={{
              position: 'relative',
              zIndex: 3,
              fontSize: '0.46rem',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: isPlanning ? theme.accentSoft : 'rgba(250, 247, 242, 0.84)',
            }}
          >
            {stageInfo.coverFooter}
          </Typography>
        </Box>

        {/* Right compact synced typewriter + sub-question + verb pill */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minWidth: 0,
            alignSelf: 'center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 1.25,
          }}
        >
          <Box>
            {isPlanning && (
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.65,
                  mb: 0.65,
                  px: 1.1,
                  py: 0.25,
                  borderRadius: '999px',
                  border: `1px solid ${theme.border}`,
                  bgcolor: 'rgba(255, 255, 255, 0.06)',
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    bgcolor: theme.accent,
                  }}
                />
                <Typography
                  sx={{
                    fontFamily: 'var(--font-ysabeau-infant)',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: theme.accentSoft,
                    lineHeight: 1.2,
                  }}
                >
                  Still in planning
                </Typography>
              </Box>
            )}
            <Box sx={{ minHeight: { xs: '3.45rem', md: '3.8rem' }, mb: 0.6 }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`eco-m-${item.id}-${slideIndex}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Typography
                    sx={{
                      fontFamily: 'var(--font-source-serif), Georgia, serif',
                      fontWeight: 500,
                      color: theme.ink,
                      fontSize: { xs: '0.92rem', md: '1.02rem' },
                      lineHeight: 1.24,
                      letterSpacing: '-0.015em',
                    }}
                  >
                    {activeSlide.main}
                  </Typography>
                </motion.div>
              </AnimatePresence>
            </Box>

            <Box sx={{ minHeight: '2.1rem' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`mini-q-${item.id}-${slideIndex}`}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.24 }}
                >
                  <Typography
                    sx={{
                      fontFamily: 'var(--font-ysabeau-infant)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      lineHeight: 1.35,
                      color: theme.accentSoft,
                    }}
                  >
                    {activeSlide.question}
                  </Typography>
                </motion.div>
              </AnimatePresence>
            </Box>
          </Box>

          <Box
            component="span"
            sx={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 96,
              whiteSpace: 'nowrap',
              px: 2.25,
              py: 0.65,
              borderRadius: '999px',
              bgcolor: isHovered ? theme.accent : theme.ctaBg,
              color: theme.ctaInk,
              fontFamily: 'var(--font-quicksand)',
              fontSize: '0.78rem',
              fontWeight: 800,
              transition: 'background-color 0.22s ease',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={`mini-cta-${item.id}-${slideIndex}`}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'inline-block' }}
              >
                {activeSlide.cta}
              </motion.span>
            </AnimatePresence>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export const EcosystemCard: React.FC<EcosystemCardProps> = ({
  item,
  themeColor,
}) => {
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);

  const normalizedType = String(item.type || '').toLowerCase();

  const isJobOrOpportunity =
    normalizedType === 'jobs' ||
    normalizedType === 'internships' ||
    normalizedType === 'opportunities' ||
    normalizedType === 'volunteering';

  const isLivestream =
    normalizedType === 'activities' ||
    normalizedType === 'live' ||
    normalizedType === 'video' ||
    normalizedType === 'livestream' ||
    Boolean(item.isLive) ||
    item.categoryLabel === 'LIVESTREAM';

  const isMission =
    normalizedType === 'missions' ||
    normalizedType === 'book' ||
    normalizedType === 'initiative' ||
    normalizedType === 'innovation' ||
    normalizedType === 'venture' ||
    normalizedType === 'project';

  // Asymmetric corner radii for swimlane flow: First card super-rounded left, Last card super-rounded right
  const cardBorderRadius = '20px'; // Standardized smooth radii

  const getCareerColor = (type: string) => {
    if (type?.toLowerCase().includes('job')) return '#10b981'; // Emerald for Jobs
    if (type?.toLowerCase().includes('intern')) return '#3b82f6'; // Blue for Internships
    if (type?.toLowerCase().includes('volunteer')) return '#ec4899'; // Pink for Volunteering
    if (type?.toLowerCase().includes('opportunit')) return '#8b5cf6'; // Purple for Opportunities
    return themeColor || '#10b981';
  };
  const careerColor = getCareerColor(item.type || '');

  const liveStatus = React.useMemo(() => {
    if (item.metaInfo?.toLowerCase().includes('happening now') || item.metaInfo?.toLowerCase().includes('live')) return 'live';
    if (item.metaInfo?.toLowerCase().includes('ended') || item.metaInfo?.toLowerCase().includes('past') || item.metaInfo?.toLowerCase().includes('replay')) return 'past';
    return 'upcoming';
  }, [item.metaInfo]);

  // ════════════════════════════════════════════════════════════════════════
  // 1. CLEAN SWISS OPPORTUNITY CARD (Jobs, Internships, Opportunities)
  // ════════════════════════════════════════════════════════════════════════
  if (isJobOrOpportunity) {
    return (
      <Card
        variant="outlined"
        onClick={() => router.push(item.link || '#')}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        sx={{
          height: '100%',
          minHeight: 280,
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '22px',
          boxShadow: isHovered ? '0 18px 36px -12px rgba(15, 23, 42, 0.14)' : '0 4px 16px -6px rgba(15, 23, 42, 0.05)',
          transform: isHovered ? 'translateY(-4px)' : 'none',
          transition: 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease, border-color 0.25s ease',
          cursor: 'pointer',
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          '&:hover': { borderColor: `${careerColor}55` },
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
            {(item.companyLogo || item.authorAvatarUrl) ? (
              <Box sx={{ width: 38, height: 38, borderRadius: '10px', bgcolor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', p: 0.5 }}>
                <Box component="img" src={item.companyLogo || item.authorAvatarUrl} alt={item.authorOrOperator} sx={{ maxHeight: 28, maxWidth: 28, objectFit: 'contain', display: 'block' }} />
              </Box>
            ) : (
              <Avatar sx={{ width: 38, height: 38, bgcolor: '#f1f5f9', color: careerColor, fontWeight: 800, borderRadius: '10px', fontSize: '0.95rem' }}>
                {item.authorOrOperator.charAt(0)}
              </Avatar>
            )}

            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: careerColor }} />
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: careerColor }}>
                {item.type}
              </Typography>
            </Box>
          </Box>

          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontSize: '0.82rem', color: '#64748b', fontWeight: 600, mb: 0.5 }}>
            {item.authorOrOperator}
          </Typography>
          <Typography
            variant="h6"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              color: '#0f172a',
              lineHeight: 1.22,
              fontSize: '1.22rem',
              letterSpacing: '-0.015em',
              mb: 1.75,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.title}
          </Typography>

          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontSize: '0.84rem', fontWeight: 600, color: '#475569' }}>
            {[item.locationOrSalary, item.metaInfo || 'Actively Hiring'].filter(Boolean).join(' · ')}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', pt: 2, mt: 2.5 }}>
          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>
            View role
          </Typography>
          <ArrowForwardIcon sx={{ fontSize: 17, color: careerColor, transform: isHovered ? 'translateX(4px)' : 'none', transition: 'transform 0.25s ease' }} />
        </Box>
      </Card>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // 1.5 PROTRUDING SOFT-COVER BOOK & PROJECT CARD (Books & Projects Lane)
  // ════════════════════════════════════════════════════════════════════════
  if (isMission) {
    const isBook = String(item.type || '').toLowerCase() === 'book';
    if (isBook) {
      return (
        <CompactProtrudingBookCard
          item={item}
          onNavigate={() => router.push(item.link || '/projects')}
        />
      );
    }

    return (
      <Card
        variant="outlined"
        onClick={() => router.push(item.link || '/projects')}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        sx={{
          position: 'relative',
          height: '100%',
          minHeight: 248,
          bgcolor: '#FAFBF9',
          border: '1px solid #E2E8F0',
          borderRadius: '22px',
          boxShadow: isHovered
            ? '0 20px 40px -16px rgba(4, 55, 42, 0.16)'
            : '0 6px 20px -10px rgba(15, 23, 42, 0.06)',
          transform: isHovered ? 'translateY(-4px)' : 'none',
          transition:
            'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease, border-color 0.25s ease',
          cursor: 'pointer',
          p: 2.75,
          display: 'flex',
          alignItems: 'center',
          gap: 2.5,
          overflow: 'hidden',
          '&:hover': { borderColor: '#CBD5E1' },
        }}
      >
        <Box sx={{ width: 112, height: 158, borderRadius: '14px', overflow: 'hidden', flexShrink: 0, bgcolor: '#064E3B', boxShadow: '0 10px 22px -8px rgba(4, 55, 42, 0.28)' }}>
          <CardMedia component="img" image={item.thumbnailUrl} alt={item.title} sx={{ width: '100%', height: '100%', objectFit: 'cover', transform: isHovered ? 'scale(1.05)' : 'none', transition: 'transform 0.4s ease' }} />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
          <Box>
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#1B5E20' }} />
              <Typography
                sx={{
                  fontFamily: 'var(--font-ysabeau-infant)',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: '#064E3B',
                }}
              >
                {item.type || 'Project'}
              </Typography>
            </Box>

            <Typography
              variant="h6"
              sx={{
                fontFamily: 'var(--font-source-serif), Georgia, serif',
                fontWeight: 500,
                color: '#0F172A',
                lineHeight: 1.24,
                letterSpacing: '-0.015em',
                fontSize: '1.16rem',
                mb: 0.9,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {item.title}
            </Typography>

            <Typography
              sx={{
                fontFamily: 'var(--font-ysabeau-infant)',
                fontSize: '0.82rem',
                lineHeight: 1.45,
                color: '#475569',
                fontWeight: 600,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {item.metaInfo || 'Open Chapter Ledger'}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              pt: 1.5,
              mt: 1.75,
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <Typography
              sx={{
                fontFamily: 'var(--font-ysabeau-infant)',
                fontWeight: 700,
                fontSize: '0.82rem',
                color: '#064E3B',
              }}
            >
              View project
            </Typography>
            <ArrowForwardIcon
              sx={{
                fontSize: 16,
                color: '#064E3B',
                transform: isHovered ? 'translateX(4px)' : 'none',
                transition: 'transform 0.25s ease',
              }}
            />
          </Box>
        </Box>
      </Card>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. STUDIO BROADCAST MONITOR CARD (Livestreams & Videos Lane)
  // ════════════════════════════════════════════════════════════════════════
  if (isLivestream) {
    const isLiveNow = liveStatus === 'live';
    const isUpcoming = liveStatus === 'upcoming';
    const accentDot = isLiveNow ? '#EF4444' : isUpcoming ? '#F59E0B' : '#38BDF8';
    const statusLabel = isLiveNow ? 'ON AIR' : isUpcoming ? 'UPCOMING' : 'WATCH';
    const cleanSchedule = String(item.metaInfo || 'Broadcast Session')
      .replace(/^UPCOMING\s*[•·-]\s*/i, '')
      .trim();

    return (
      <Card
        variant="outlined"
        onClick={() => router.push(item.link || '#')}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        sx={{
          height: '100%',
          bgcolor: '#0D1017',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '24px',
          boxShadow: isHovered
            ? '0 24px 48px -14px rgba(9, 13, 22, 0.44)'
            : '0 10px 26px -10px rgba(9, 13, 22, 0.24)',
          transform: isHovered ? 'translateY(-4px)' : 'none',
          transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease, border-color 0.25s ease',
          cursor: 'pointer',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          p: 1.5,
          '&:hover': { borderColor: 'rgba(255, 255, 255, 0.2)' },
        }}
      >
        {/* Framed Studio Monitor Screen (inset 16:9 screen so it looks like a real display) */}
        <Box
          sx={{
            position: 'relative',
            aspectRatio: '16/9',
            borderRadius: '16px',
            overflow: 'hidden',
            flexShrink: 0,
            bgcolor: '#05070B',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <CardMedia
            component="img"
            image={item.thumbnailUrl || 'https://images.unsplash.com/photo-1591696205602-2f950c417cb9?auto=format&fit=crop&q=80&w=800'}
            alt={item.title}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: isHovered ? 'scale(1.04)' : 'scale(1)',
              transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(9,13,22,0.52) 0%, rgba(9,13,22,0.06) 45%, rgba(9,13,22,0.72) 100%)',
            }}
          />

          {/* Top Bar: Quiet ON AIR / UPCOMING + Tabular Time */}
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              zIndex: 2,
            }}
          >
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.25,
                py: 0.45,
                borderRadius: '999px',
                bgcolor: 'rgba(9, 13, 22, 0.72)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: accentDot,
                  ...(isLiveNow ? { animation: `${pulseAnimation} 1.6s infinite` } : {}),
                }}
              />
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 800, fontSize: '0.68rem', letterSpacing: '0.09em', color: '#F8FAFC' }}>
                {statusLabel}
              </Typography>
            </Box>

            {cleanSchedule && (
              <Box
                sx={{
                  px: 1.2,
                  py: 0.4,
                  borderRadius: '999px',
                  bgcolor: 'rgba(9, 13, 22, 0.72)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                }}
              >
                <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.7rem', color: '#E2E8F0', fontVariantNumeric: 'tabular-nums' }}>
                  {cleanSchedule}
                </Typography>
              </Box>
            )}
          </Box>

          {/* Clean Corner Studio Play Button (never blocks subject's face in center) */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 12,
              right: 12,
              width: 40,
              height: 40,
              borderRadius: '50%',
              bgcolor: isHovered ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)',
              color: '#0D1017',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.42)',
              transform: isHovered ? 'scale(1.08)' : 'scale(1)',
              transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
              zIndex: 2,
            }}
          >
            <PlayArrowIcon sx={{ fontSize: 22, ml: 0.2 }} />
          </Box>
        </Box>

        {/* Studio Lower Info Panel */}
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', px: 1.5, pt: 2, pb: 1.25 }}>
          <Typography
            variant="h6"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              color: '#F8FAFC',
              lineHeight: 1.22,
              fontSize: '1.16rem',
              letterSpacing: '-0.015em',
              mb: 2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.title}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 1.5, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1, minWidth: 0 }}>
              <Avatar src={item.authorAvatarUrl} sx={{ width: 26, height: 26, border: '1px solid rgba(255, 255, 255, 0.2)' }} />
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.82rem', color: '#CBD5E1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.authorOrOperator}
              </Typography>
            </Box>

            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: isHovered ? '#FFFFFF' : '#94A3B8', transition: 'color 0.2s ease', flexShrink: 0 }}>
              <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.78rem' }}>
                {isLiveNow ? 'Join live' : isUpcoming ? 'Details' : 'Watch'}
              </Typography>
              <ArrowForwardIcon sx={{ fontSize: 15, transform: isHovered ? 'translateX(3px)' : 'none', transition: 'transform 0.25s ease' }} />
            </Box>
          </Box>
        </Box>
      </Card>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. SYSTEM INTELLIGENCE BRIEF (Articles & Research Dossiers)
  // ════════════════════════════════════════════════════════════════════════
  const eraRaw = (item.era || 'Present').toLowerCase();
  const eraLabel = (item.era || 'Present').toUpperCase();
  const subcategoryTag = (item.categoryLabel || 'SAVINGS').toUpperCase();
  const organizationName = item.organizationName || 'FoodNerve Systems';

  // Dynamic Era color palette for subcategory & era pills
  const getSubcategoryBgColor = (eraStr: string) => {
    if (eraStr.includes('future') || eraStr.includes('next')) {
      return 'rgba(147, 51, 234, 0.45)'; // Electric Purple for Future
    } else if (eraStr.includes('past') || eraStr.includes('history')) {
      return 'rgba(217, 119, 6, 0.45)'; // Warm Amber for Past
    }
    return 'rgba(22, 163, 74, 0.45)'; // Vibrant Emerald for Present
  };

  const getEraBgColor = (eraStr: string) => {
    if (eraStr.includes('future')) {
      return 'rgba(58, 12, 89, 0.55)'; // Deep Indigo for Future
    } else if (eraStr.includes('past')) {
      return 'rgba(67, 20, 7, 0.55)'; // Deep Terracotta for Past
    }
    return 'rgba(15, 23, 42, 0.55)'; // Slate Navy for Present
  };

  const articleTargetUrl = (item.link && item.link !== '/learn') 
    ? item.link 
    : `/learn/article/${item.slug || item.id}`;

  return (
    <Card
      variant="outlined"
      onClick={() => router.push(articleTargetUrl)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{
        height: '100%',
        bgcolor: 'transparent',
        border: 'none',
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'visible',
        position: 'relative',
        p: 0,
        cursor: 'pointer',
        transform: isHovered ? 'translateY(-4px)' : 'none',
        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* COHESIVE DUAL-PILL CAPSULE AT THE VERY TOP EDGE (SOFTENED ASYMMETRIC INNER RADII) */}
      <Box
        sx={{
          position: 'absolute',
          top: -8,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 25,
          display: 'flex',
          alignItems: 'center',
          gap: 0.3,
          width: 'max-content',
        }}
      >
        {/* Subcategory Pill */}
        <Chip
          label={subcategoryTag}
          size="small"
          sx={{
            bgcolor: getSubcategoryBgColor(eraRaw),
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: '#ffffff',
            fontWeight: 900,
            fontSize: '0.6rem',
            height: 20,
            px: 1,
            borderRadius: '999px 12px 12px 999px',
            letterSpacing: '0.05em',
            boxShadow: 'none',
            border: 'none',
          }}
        />

        {/* Era Pill */}
        <Chip
          label={eraLabel}
          size="small"
          sx={{
            bgcolor: getEraBgColor(eraRaw),
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: '#ffffff',
            fontWeight: 900,
            fontSize: '0.6rem',
            height: 20,
            px: 1,
            borderRadius: '12px 999px 999px 12px',
            letterSpacing: '0.05em',
            boxShadow: 'none',
            border: 'none',
          }}
        />
      </Box>

      {/* NARROWER COVER IMAGE CONTAINER (Sits cleanly inside wider text base) */}
      <Box
        sx={{
          position: 'relative',
          width: '92%',
          mx: 'auto',
          mt: 1,
          pt: '52%',
          bgcolor: '#0f172a',
          borderRadius: '24px 24px 0 0',
          overflow: 'hidden',
          boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
        }}
      >
        <CardMedia
          component="img"
          image={item.thumbnailUrl}
          alt={item.title}
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: isHovered ? 'scale(1.06)' : 'scale(1)',
            transition: 'transform 0.4s ease',
          }}
        />
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 60%, rgba(15,23,42,0.35) 100%)' }} />
      </Box>

      {/* WIDER TEXT CONTAINER BASE (Asymmetric Corner Radii for Swimlane Flow & Hover Motion) */}
      <Box
        sx={{
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: cardBorderRadius,
          mt: isHovered ? '-26px' : '-16px',
          position: 'relative',
          zIndex: 2,
          p: { xs: 2.2, sm: 2.5 },
          pt: 2.5,
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between',
          transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: isHovered ? '0 20px 45px -6px rgba(0,0,0,0.14)' : '0 6px 24px -4px rgba(0,0,0,0.04)',
          transform: isHovered ? 'translateY(-4px)' : 'none',
        }}
      >
        <Box>
          {/* Title */}
          <Typography
            variant="h6"
            sx={{
              fontWeight: 900,
              color: '#0f172a',
              lineHeight: 1.3,
              fontSize: { xs: '1rem', sm: '1.1rem' },
              letterSpacing: '-0.01em',
              mb: 1.25,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.title}
          </Typography>

          {/* Clean Reading Time & Date (replaces ticker tape) */}
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, mb: 1.75, color: '#64748b' }}>
            <AccessTimeOutlinedIcon sx={{ fontSize: 15, color: '#64748b' }} />
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.8rem', color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
              {item.metaInfo || '5 min read'}
              {(item as any).dateAdded
                ? ` · ${new Date((item as any).dateAdded).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                : ''}
            </Typography>
          </Box>
        </Box>

        {/* FOOTER: Smaller & Ultra-Premium Author Name & Organization Section */}
        <Box sx={{ pt: 1.2, borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar
            src={item.authorAvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}
            sx={{ width: 26, height: 26, border: '1px solid #e2e8f0' }}
          />
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: '0.78rem', color: '#0f172a', lineHeight: 1.1 }}>
              {item.authorOrOperator}
            </Typography>
            <Typography sx={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, lineHeight: 1 }}>
              {organizationName}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Card>
  );
};
