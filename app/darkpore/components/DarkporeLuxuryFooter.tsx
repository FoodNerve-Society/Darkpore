'use client';

import React from 'react';
import Link from 'next/link';
import { Box, Container, Stack, Typography } from '@mui/material';
import { Lock } from 'lucide-react';
import { DP_COLORS, DP_SERIF_FONT } from './darkporeProTokens';

export default function DarkporeLuxuryFooter({ variant }: { variant: 'books' | 'studio' }) {
  const isBooks = variant === 'books';

  return (
    <Box
      component="footer"
      sx={{
        borderTop: '1px solid rgba(224, 168, 46, 0.16)',
        pt: { xs: 5, md: 6.5 },
        pb: { xs: 4, md: 5 },
        bgcolor: DP_COLORS.deepForestDark,
        color: '#FAF7F1',
        position: 'relative',
        zIndex: 10,
      }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'center', md: 'flex-start' },
            gap: 4,
            mb: 3.5,
          }}
        >
          {/* Brand Block */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'center', md: 'flex-start' },
              textAlign: { xs: 'center', md: 'left' },
            }}
          >
            <Box
              component={Link}
              href={isBooks ? '/books' : '/'}
              sx={{
                mb: 1.5,
                px: 1.4,
                py: 0.7,
                bgcolor: '#FFFFFF',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(0,0,0,0.24)',
              }}
            >
              <Box
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: '7px',
                  bgcolor: DP_COLORS.deepForest,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: DP_SERIF_FONT,
                    fontStyle: 'italic',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    color: DP_COLORS.goldBright,
                  }}
                >
                  D
                </Typography>
              </Box>
              <Typography
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  color: DP_COLORS.ink,
                }}
              >
                {isBooks ? 'Darkpore Books' : 'Darkpore Media Africa'}
              </Typography>
            </Box>

            <Typography
              sx={{
                color: 'rgba(250, 247, 241, 0.72)',
                fontSize: '0.86rem',
                lineHeight: 1.65,
                maxWidth: 370,
              }}
            >
              {isBooks
                ? 'Practical 40-chapter guidance, honest 5-pillar parent audits, and calm weekly accountability for families raising sons across Africa and the diaspora.'
                : 'A 1-to-n African venture studio engineering physical infrastructure, agricultural supply rails, and generational leadership initiatives.'}
            </Typography>
          </Box>

          {/* Navigation & Confidentiality */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'center', md: 'flex-end' },
              gap: 1.25,
            }}
          >
            <Stack
              direction={{ xs: 'row', md: 'column' }}
              spacing={{ xs: 2, md: 0.85 }}
              sx={{ flexWrap: 'wrap', justifyContent: 'center', textAlign: { xs: 'center', md: 'right' }, mb: 0.75 }}
            >
              <Typography
                sx={{
                  display: { xs: 'none', md: 'block' },
                  fontWeight: 800,
                  color: '#FFFFFF',
                  fontSize: '0.74rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  mb: 0.4,
                }}
              >
                Navigation
              </Typography>
              {(isBooks
                ? [
                    { label: 'Chapter Reels', href: '/books#reels-section' },
                    { label: 'Free Son Audit', href: '/books/audit' },
                    { label: 'My Son Page', href: '/books/my-son' },
                    { label: 'Author Studio', href: '/books/studio' },
                    { label: 'Darkpore Studio', href: '/' },
                  ]
                : [
                    { label: 'Active Ventures', href: '/ventures' },
                    { label: 'Our Manifesto', href: '/thesis' },
                    { label: 'Books & Parent Audit', href: '/books' },
                    { label: 'Partners & Deal Intake', href: '/partners' },
                    { label: 'Model Stress Test', href: '/stress-test' },
                  ]
              ).map((item) => (
                <Box
                  key={item.href}
                  component={Link}
                  href={item.href}
                  sx={{
                    color: 'rgba(250, 247, 241, 0.74)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                    '&:hover': { color: DP_COLORS.goldBright },
                    transition: 'color 0.2s',
                  }}
                >
                  {item.label}
                </Box>
              ))}
            </Stack>

            <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
              <Lock size={14} color="#34D399" />
              <Typography sx={{ color: '#FAF7F1', fontWeight: 600, fontSize: '0.76rem' }}>
                {isBooks
                  ? 'Strict Family Privacy · Anonymous Live Q&A · Zero Data Resale'
                  : 'Institutional Governance · Private Deal-Room Confidentiality'}
              </Typography>
            </Stack>
          </Box>
        </Box>

        <Box
          sx={{
            pt: 2.5,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          <Typography
            sx={{
              color: 'rgba(250, 247, 241, 0.56)',
              fontSize: '0.78rem',
              textAlign: { xs: 'center', sm: 'left' },
            }}
          >
            © {new Date().getFullYear()} Darkpore Media Africa · Lagos &amp; Diaspora.
          </Typography>
          <Stack direction="row" spacing={2.5} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            <Box
              component={Link}
              href="/legal"
              sx={{
                color: 'rgba(250, 247, 241, 0.58)',
                fontSize: '0.78rem',
                textDecoration: 'none',
                '&:hover': { color: '#FFFFFF' },
              }}
            >
              Privacy &amp; Compliance
            </Box>
            <Box
              component={Link}
              href="/books"
              sx={{
                color: 'rgba(250, 247, 241, 0.58)',
                fontSize: '0.78rem',
                textDecoration: 'none',
                '&:hover': { color: '#FFFFFF' },
              }}
            >
              Books
            </Box>
            <Box
              component={Link}
              href="/partners"
              sx={{
                color: 'rgba(250, 247, 241, 0.58)',
                fontSize: '0.78rem',
                textDecoration: 'none',
                '&:hover': { color: '#FFFFFF' },
              }}
            >
              Contact
            </Box>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
