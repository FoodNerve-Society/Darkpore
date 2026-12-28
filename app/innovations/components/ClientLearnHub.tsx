'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  InputAdornment,
  IconButton,
  Grid,
  alpha,
} from '@mui/material';
import { motion } from 'framer-motion';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { EcosystemCard } from './EcosystemCard';
import { EcosystemItem } from './TabbedHero';

interface LearningMaterial {
  id: string;
  slug: string;
  title: string;
  type: 'article' | 'video' | 'class' | 'livestream' | 'report';
  thumbnailUrl: string;
  previewText?: string;
  isPremium?: boolean;
  dateAdded: string;
  author?: string;
  authorAvatarUrl?: string;
  readTime?: string;
  challengeId: string;
  challengeTitle: string;
  categoryLabel?: string;
  era?: string;
  link?: string;
}

interface ClientLearnHubProps {
  initialMaterials: LearningMaterial[];
  categories: string[];
  tenantName: string;
}

const EMERALD = '#10b981';
const BLUE = '#3b82f6';
const AMBER = '#f59e0b';
const SKY = '#0284c7';
const FOREST = '#1b5e20';

const VALID_TYPES = ['all', 'article', 'livestream', 'video', 'class'] as const;
type FilterType = (typeof VALID_TYPES)[number];

const TYPE_TABS: { id: FilterType; label: string; color: string }[] = [
  { id: 'all', label: 'All', color: EMERALD },
  { id: 'article', label: 'Articles', color: BLUE },
  { id: 'livestream', label: 'Livestreams', color: AMBER },
  { id: 'video', label: 'Videos', color: SKY },
  { id: 'class', label: 'Classes', color: FOREST },
];

function mapMaterialToCardItem(material: LearningMaterial): EcosystemItem & { dateAdded?: string } {
  const mappedType =
    material.type === 'livestream'
      ? 'Live'
      : material.type === 'video'
        ? 'Video'
        : 'Article';

  return {
    id: material.id || material.slug,
    slug: material.slug,
    type: mappedType as EcosystemItem['type'],
    title: material.title,
    thumbnailUrl: material.thumbnailUrl,
    link: material.link || `/learn/${material.type || 'article'}/${material.slug}`,
    authorOrOperator: material.author || 'FoodNerve Editorial',
    authorAvatarUrl: material.authorAvatarUrl,
    organizationName: material.challengeTitle || 'FoodNerve',
    categoryLabel: material.categoryLabel || material.challengeTitle || 'ARTICLE',
    era: material.era || 'Present',
    metaInfo: material.readTime || '5 min read',
    dateAdded: material.dateAdded,
    tags: [],
  };
}

function LearnHubInner({ initialMaterials, categories, tenantName }: ClientLearnHubProps) {
  const searchParams = useSearchParams();
  const initialTypeParam = (searchParams.get('type') || 'all').toLowerCase() as FilterType;
  const resolvedInitialType: FilterType = VALID_TYPES.includes(initialTypeParam) ? initialTypeParam : 'all';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<FilterType>(resolvedInitialType);

  const typeCounts = useMemo(() => {
    const counts: Record<FilterType, number> = {
      all: initialMaterials.length,
      article: 0,
      livestream: 0,
      video: 0,
      class: 0,
    };
    initialMaterials.forEach((m) => {
      if (m.type === 'article' || m.type === 'report') counts.article += 1;
      else if (m.type === 'livestream') counts.livestream += 1;
      else if (m.type === 'video') counts.video += 1;
      else if (m.type === 'class') counts.class += 1;
    });
    return counts;
  }, [initialMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialMaterials.filter((material) => {
      const matchesSearch =
        !q ||
        material.title.toLowerCase().includes(q) ||
        (material.previewText || '').toLowerCase().includes(q) ||
        (material.author || '').toLowerCase().includes(q) ||
        (material.challengeTitle || '').toLowerCase().includes(q);

      const matchesCategory = !selectedCategory || material.challengeTitle === selectedCategory;

      const matchesType =
        selectedType === 'all' ||
        (selectedType === 'article'
          ? material.type === 'article' || material.type === 'report'
          : material.type === selectedType);

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [initialMaterials, searchQuery, selectedCategory, selectedType]);

  const activeThemeColor = TYPE_TABS.find((t) => t.id === selectedType)?.color || EMERALD;
  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCategory || selectedType !== 'all');

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', pb: 14, position: 'relative', overflow: 'hidden' }}>
      {/* Ambient Mesh Background (matches /careers) */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 480,
          pointerEvents: 'none',
          zIndex: 0,
          backgroundImage: [
            `radial-gradient(ellipse 80% 60% at 20% 20%, ${alpha(EMERALD, 0.14)} 0%, transparent 70%)`,
            `radial-gradient(ellipse 60% 80% at 80% 10%, ${alpha(BLUE, 0.12)} 0%, transparent 70%)`,
          ].join(', '),
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            opacity: 0.6,
          }}
        />
      </Box>

      {/* Centered Hero Section (matches /careers) */}
      <Box
        sx={{
          pt: { xs: 13, md: 16 },
          pb: { xs: 5, md: 6 },
          position: 'relative',
          zIndex: 2,
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 6 } }}>
          <Box sx={{ maxWidth: 800, mx: 'auto', textAlign: 'center' }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.8,
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                px: 1.8,
                py: 0.5,
                borderRadius: '999px',
                boxShadow: '0 2px 10px rgba(16, 185, 129, 0.08)',
                mb: 2,
              }}
            >
              <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: EMERALD }} />
              <Typography sx={{ color: '#047857', fontWeight: 800, fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Learn
              </Typography>
            </Box>

            <Typography
              variant="h2"
              sx={{
                fontWeight: 900,
                color: '#0f172a',
                mb: 1.8,
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
                fontSize: { xs: '2.2rem', sm: '2.8rem', md: '3.4rem' },
              }}
            >
              Articles, livestreams, and <br />practical guides.
            </Typography>
            <Typography
              sx={{
                color: '#64748b',
                fontWeight: 500,
                lineHeight: 1.6,
                maxWidth: 580,
                mx: 'auto',
                fontSize: { xs: '0.95rem', sm: '1.05rem' },
              }}
            >
              Explore articles, watch live sessions, and study guides across {tenantName}.
            </Typography>
          </Box>
        </Container>
      </Box>

      {/* Main Content Container (matches /careers search + glass pill bar) */}
      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 10, px: { xs: 2, sm: 3, md: 6 } }}>
        {/* 1. Centered Global Search Bar */}
        <Box sx={{ maxWidth: 640, mx: 'auto', mb: 3 }}>
          <TextField
            fullWidth
            placeholder="Search articles, livestreams, topics, or authors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="medium"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: activeThemeColor, fontSize: 22, ml: 1 }} />
                  </InputAdornment>
                ),
                endAdornment: searchQuery ? (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Clear search" onClick={() => setSearchQuery('')}>
                      <ClearIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '20px',
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 24px -4px rgba(0,0,0,0.06)',
                '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.9)' },
                '&:hover fieldset': { borderColor: activeThemeColor },
                '&.Mui-focused fieldset': { borderColor: activeThemeColor, borderWidth: '2px' },
              },
            }}
          />
        </Box>

        {/* 2. Frosted Spring Pill Category Tab Menu (matches CareersBoard) */}
        <Box sx={{ display: 'flex', width: '100%', mb: 3, alignItems: 'center', justifyContent: 'center' }}>
          <Box sx={{ position: 'relative', width: 'max-content', maxWidth: '100%' }}>
            <Box
              sx={{
                width: '100%',
                display: 'flex',
                justifyContent: { xs: 'flex-start', sm: 'center' },
                alignItems: 'center',
                overflowX: 'auto',
                p: 0.75,
                gap: 1.2,
                bgcolor: 'rgba(255, 255, 255, 0.75)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: '32px',
                border: '1px solid rgba(255, 255, 255, 0.9)',
                boxShadow: '0 8px 30px -6px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)',
                '::-webkit-scrollbar': { display: 'none' },
              }}
            >
              {TYPE_TABS.map((tab) => {
                const isActive = selectedType === tab.id;
                const count = typeCounts[tab.id];
                return (
                  <Box
                    key={tab.id}
                    onClick={() => setSelectedType(tab.id)}
                    sx={{
                      px: { xs: 2, sm: 2.8 },
                      py: 1.2,
                      position: 'relative',
                      zIndex: 2,
                      color: isActive ? '#ffffff' : '#475569',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      borderRadius: '999px',
                      '&:hover': {
                        color: isActive ? '#ffffff' : '#0f172a',
                      },
                    }}
                  >
                    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1, alignItems: 'center', position: 'relative', zIndex: 2 }}>
                      <Typography
                        sx={{
                          fontWeight: isActive ? 900 : 700,
                          textTransform: 'none',
                          fontSize: { xs: '0.85rem', sm: '0.92rem' },
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {tab.label}
                      </Typography>
                      {count > 0 && (
                        <Box
                          sx={{
                            bgcolor: isActive ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.06)',
                            color: isActive ? '#ffffff' : '#64748b',
                            px: 0.9,
                            py: 0.2,
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {count}
                        </Box>
                      )}
                    </Box>

                    {isActive && (
                      <motion.div
                        layoutId="active-learn-type"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: '999px',
                          backgroundColor: tab.color,
                          boxShadow: `0 6px 18px -4px ${alpha(tab.color, 0.55)}`,
                          zIndex: 1,
                        }}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* 3. Topic Sub-Filter Row */}
        {categories.length > 1 && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: { xs: 'flex-start', md: 'center' },
              gap: 1,
              pb: 1.5,
              mb: 4,
              overflowX: 'auto',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            <Button
              size="small"
              onClick={() => setSelectedCategory(null)}
              sx={{
                flexShrink: 0,
                textTransform: 'none',
                borderRadius: '999px',
                px: 2,
                py: 0.5,
                fontWeight: 700,
                fontSize: '0.8rem',
                bgcolor: !selectedCategory ? '#0f172a' : 'rgba(255,255,255,0.85)',
                color: !selectedCategory ? '#ffffff' : '#475569',
                border: '1px solid',
                borderColor: !selectedCategory ? '#0f172a' : '#e2e8f0',
                '&:hover': { bgcolor: !selectedCategory ? '#1e293b' : '#ffffff' },
              }}
            >
              All Topics
            </Button>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <Button
                  key={cat}
                  size="small"
                  onClick={() => setSelectedCategory(isSelected ? null : cat)}
                  sx={{
                    flexShrink: 0,
                    textTransform: 'none',
                    borderRadius: '999px',
                    px: 2,
                    py: 0.5,
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    bgcolor: isSelected ? '#0f172a' : 'rgba(255,255,255,0.85)',
                    color: isSelected ? '#ffffff' : '#475569',
                    border: '1px solid',
                    borderColor: isSelected ? '#0f172a' : '#e2e8f0',
                    '&:hover': { bgcolor: isSelected ? '#1e293b' : '#ffffff' },
                  }}
                >
                  {cat}
                </Button>
              );
            })}
          </Box>
        )}

        {/* 4. Native Cards Grid */}
        {filteredMaterials.length > 0 ? (
          <Grid container spacing={3.5} sx={{ pt: 1 }}>
            {filteredMaterials.map((material) => {
              const cardItem = mapMaterialToCardItem(material);
              const accent =
                material.type === 'livestream'
                  ? AMBER
                  : material.type === 'video'
                    ? SKY
                    : BLUE;

              return (
                <Grid key={material.id || material.slug} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Box sx={{ height: '100%' }}>
                    <EcosystemCard item={cardItem} themeColor={accent} />
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Box
            sx={{
              py: 10,
              px: 3,
              textAlign: 'center',
              bgcolor: '#ffffff',
              borderRadius: '24px',
              border: '1px solid #e2e8f0',
              mt: 2,
              maxWidth: 520,
              mx: 'auto',
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
              No matching articles or sessions
            </Typography>
            <Typography sx={{ color: '#64748b', mb: 3 }}>
              Try a different search word or reset your filters.
            </Typography>
            {hasActiveFilters && (
              <Button
                variant="contained"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(null);
                  setSelectedType('all');
                }}
                sx={{
                  bgcolor: EMERALD,
                  color: '#ffffff',
                  borderRadius: '999px',
                  px: 3,
                  py: 1,
                  textTransform: 'none',
                  fontWeight: 700,
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#059669', boxShadow: 'none' },
                }}
              >
                Clear filters
              </Button>
            )}
          </Box>
        )}
      </Container>
    </Box>
  );
}

export default function ClientLearnHub(props: ClientLearnHubProps) {
  return (
    <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }} />}>
      <LearnHubInner {...props} />
    </Suspense>
  );
}
