'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Button, Collapse, IconButton, Stack, Typography } from '@mui/material';
import { ArrowRight, BookOpen, Menu, Sparkles, UserCheck, X } from 'lucide-react';
import { DP_BUTTON_FONT, DP_COLORS, DP_SERIF_FONT } from './darkporeProTokens';

export interface DarkporePillNavbarProps {
  variant: 'books' | 'studio';
  noticeText?: string;
  noticeHref?: string;
  noticeCta?: string;
  hidden?: boolean;
  onBookCallClick?: () => void;
}

export default function DarkporePillNavbar({
  variant,
  noticeText,
  noticeHref,
  noticeCta,
  hidden = false,
  onBookCallClick,
}: DarkporePillNavbarProps) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isBooks = variant === 'books';

  const resolvedNoticeText =
    noticeText ||
    (isBooks
      ? 'Early-Bird Launch Edition · ₦9,999 · Founding 200 Parents + Free Saturday Q&A'
      : 'Flagship Release · The Boy-Child Handbook & Free Parent–Son Audit is live');
  const resolvedNoticeHref = noticeHref || (isBooks ? '/books#offer' : '/books');
  const resolvedNoticeCta = noticeCta || (isBooks ? 'Reserve copy' : 'Explore Books');

  const navItems = isBooks
    ? [
        { label: 'Reels', href: '/books#reels-section' },
        { label: 'How it works', href: '/books#how-it-works' },
        { label: 'Pre-Order', href: '/books#offer' },
        { label: 'My Son', href: '/books/my-son' },
        { label: 'Darkpore', href: '/' },
      ]
    : [
        { label: 'Ventures', href: '/ventures' },
        { label: 'Manifesto', href: '/thesis' },
        { label: 'Books', href: '/books' },
        { label: 'Partners', href: '/partners' },
      ];

  const isActivePath = (href: string) => {
    if (href.includes('#')) return false;
    const cleanPath = pathname.replace(/^\/darkpore/, '') || '/';
    return cleanPath === href;
  };

  if (hidden) return null;

  return (
    <>
      {/* Fixed Top Announcement Bar */}
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1200,
          bgcolor: DP_COLORS.deepForest,
          color: '#FAF7F1',
          minHeight: 34,
          px: 1.5,
          py: 0.45,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.25,
          borderBottom: `1px solid ${DP_COLORS.deepForestBorder}`,
          textAlign: 'center',
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: '0.7rem', sm: '0.76rem' },
            fontWeight: 600,
            color: 'rgba(250, 247, 241, 0.92)',
            display: 'flex',
            alignItems: 'center',
            gap: 0.8,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <Box
            component="span"
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: DP_COLORS.goldBright,
              display: 'inline-block',
              boxShadow: '0 0 8px rgba(224,168,46,0.8)',
            }}
          />
          <span>{resolvedNoticeText}</span>
          <Box
            component={Link}
            href={resolvedNoticeHref}
            sx={{
              color: DP_COLORS.goldBright,
              fontWeight: 800,
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
              '&:hover': { color: '#FFFFFF' },
            }}
          >
            {resolvedNoticeCta} →
          </Box>
        </Typography>
      </Box>

      {/* Fixed Translucent Floating Pill Navbar */}
      <Box
        component="header"
        sx={{
          position: 'fixed',
          top: { xs: 44, sm: 42 },
          left: 0,
          right: 0,
          mx: 'auto',
          width: { xs: 'calc(100% - 20px)', md: 'calc(100% - 48px)' },
          maxWidth: '1200px',
          zIndex: 1100,
          bgcolor: mobileOpen
            ? 'rgba(255, 255, 255, 0.97)'
            : isScrolled
              ? 'rgba(255, 255, 255, 0.9)'
              : 'rgba(255, 255, 255, 0.78)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          borderRadius: '16px 16px 24px 24px',
          border: '1px solid rgba(22, 33, 29, 0.09)',
          boxShadow: isScrolled
            ? '0 14px 36px rgba(11, 26, 21, 0.12)'
            : '0 8px 28px rgba(11, 26, 21, 0.05)',
          transition: 'background-color 0.25s ease, box-shadow 0.25s ease',
          px: { xs: 1.5, sm: 2.5 },
          py: { xs: 1.1, sm: 1.35 },
        }}
      >
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          {/* Brand Logo */}
          <Box
            component={Link}
            href={isBooks ? '/books' : '/'}
            onClick={() => setMobileOpen(false)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1.25,
              textDecoration: 'none',
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: { xs: 34, sm: 38 },
                height: { xs: 34, sm: 38 },
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #0B1A15 0%, #065F46 100%)',
                border: '1px solid rgba(224, 168, 46, 0.45)',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 4px 12px rgba(6, 95, 70, 0.22)',
                flexShrink: 0,
              }}
            >
              <Typography
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontStyle: 'italic',
                  fontWeight: 800,
                  fontSize: { xs: '1.15rem', sm: '1.3rem' },
                  color: DP_COLORS.goldBright,
                  lineHeight: 1,
                }}
              >
                D
              </Typography>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center' }}>
                <Typography
                  sx={{
                    fontFamily: DP_SERIF_FONT,
                    fontWeight: 800,
                    fontSize: { xs: '1rem', sm: '1.12rem' },
                    letterSpacing: '-0.02em',
                    color: DP_COLORS.ink,
                    lineHeight: 1.05,
                  }}
                >
                  Darkpore
                </Typography>
                <Box
                  component="span"
                  sx={{
                    px: 0.85,
                    py: 0.15,
                    borderRadius: '999px',
                    fontSize: '0.64rem',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    bgcolor: isBooks ? DP_COLORS.goldSoft : DP_COLORS.emeraldSoft,
                    color: isBooks ? '#8F5F07' : DP_COLORS.emerald,
                    border: `1px solid ${isBooks ? DP_COLORS.goldBorder : DP_COLORS.emeraldBorder}`,
                  }}
                >
                  {isBooks ? 'Books' : 'Studio'}
                </Box>
              </Stack>
              <Typography
                sx={{
                  display: { xs: 'none', sm: 'block' },
                  fontSize: '0.68rem',
                  color: DP_COLORS.inkSubtle,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  mt: 0.15,
                }}
              >
                {isBooks ? 'Boy-Child Handbook & Parent Audit' : '1-to-n African Infrastructure Venture Studio'}
              </Typography>
            </Box>
          </Box>

          {/* Desktop Nav Links + CTA */}
          <Stack direction="row" spacing={{ xs: 0.8, sm: 1.25 }} sx={{ alignItems: 'center' }}>
            <Stack
              component="nav"
              aria-label="Primary navigation"
              direction="row"
              spacing={0.5}
              sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}
            >
              {navItems.map((item) => {
                const active = isActivePath(item.href);
                return (
                  <Button
                    key={item.href}
                    component={Link}
                    href={item.href}
                    variant="text"
                    sx={{
                      color: active ? DP_COLORS.emerald : DP_COLORS.ink,
                      bgcolor: active ? DP_COLORS.emeraldSoft : 'transparent',
                      fontFamily: DP_BUTTON_FONT,
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      px: 1.5,
                      py: 0.75,
                      borderRadius: '999px',
                      '&:hover': {
                        bgcolor: 'rgba(6, 95, 70, 0.08)',
                        color: DP_COLORS.emerald,
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Stack>

            {/* Primary 2-Word Capsule CTA */}
            {isBooks ? (
              <Button
                component={Link}
                href="/books/audit"
                variant="contained"
                endIcon={<ArrowRight size={15} />}
                sx={{
                  bgcolor: DP_COLORS.emerald,
                  color: '#FFFFFF',
                  borderRadius: '999px',
                  px: { xs: 1.8, sm: 2.5 },
                  py: { xs: 0.7, sm: 0.9 },
                  fontFamily: DP_BUTTON_FONT,
                  fontWeight: 800,
                  fontSize: { xs: '0.78rem', sm: '0.86rem' },
                  boxShadow: '0 4px 14px rgba(6, 95, 70, 0.25)',
                  '&:hover': {
                    bgcolor: '#044735',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 6px 20px rgba(6, 95, 70, 0.34)',
                  },
                }}
              >
                Start Audit
              </Button>
            ) : (
              <>
                <Button
                  component={Link}
                  href="/join"
                  variant="text"
                  sx={{
                    display: { xs: 'none', lg: 'inline-flex' },
                    color: DP_COLORS.inkMuted,
                    fontFamily: DP_BUTTON_FONT,
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    borderRadius: '999px',
                    px: 1.6,
                    '&:hover': { color: DP_COLORS.ink, bgcolor: 'rgba(22,33,29,0.05)' },
                  }}
                >
                  Investor Login
                </Button>
                <Button
                  component={onBookCallClick ? 'button' : Link}
                  href={onBookCallClick ? undefined : '/partners'}
                  onClick={onBookCallClick}
                  variant="contained"
                  endIcon={<ArrowRight size={15} />}
                  sx={{
                    bgcolor: DP_COLORS.emerald,
                    color: '#FFFFFF',
                    borderRadius: '999px',
                    px: { xs: 1.8, sm: 2.4 },
                    py: { xs: 0.7, sm: 0.9 },
                    fontFamily: DP_BUTTON_FONT,
                    fontWeight: 800,
                    fontSize: { xs: '0.78rem', sm: '0.86rem' },
                    boxShadow: '0 4px 14px rgba(6, 95, 70, 0.25)',
                    '&:hover': { bgcolor: '#044735', transform: 'translateY(-1px)' },
                  }}
                >
                  Book Call
                </Button>
              </>
            )}

            {/* Mobile Hamburger Toggle */}
            <IconButton
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                color: DP_COLORS.ink,
                bgcolor: 'rgba(22, 33, 29, 0.05)',
                width: 36,
                height: 36,
                '&:hover': { bgcolor: 'rgba(6, 95, 70, 0.1)' },
              }}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </IconButton>
          </Stack>
        </Stack>

        {/* Smooth Mobile Expandable Drawer */}
        <Collapse in={mobileOpen} unmountOnExit>
          <Box
            sx={{
              mt: 1.5,
              pt: 1.5,
              borderTop: '1px solid rgba(22, 33, 29, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.6,
            }}
          >
            {navItems.map((item) => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                sx={{
                  justifyContent: 'flex-start',
                  color: DP_COLORS.ink,
                  fontWeight: 700,
                  fontSize: '0.94rem',
                  borderRadius: '12px',
                  py: 1,
                  px: 1.5,
                  '&:hover': { bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald },
                }}
              >
                {item.label}
              </Button>
            ))}

            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              {isBooks ? (
                <>
                  <Button
                    component={Link}
                    href="/books/my-son"
                    onClick={() => setMobileOpen(false)}
                    startIcon={<UserCheck size={16} />}
                    fullWidth
                    sx={{
                      borderRadius: '12px',
                      border: '1px solid rgba(22,33,29,0.14)',
                      color: DP_COLORS.ink,
                      py: 1,
                      fontWeight: 700,
                    }}
                  >
                    My Son
                  </Button>
                  <Button
                    component={Link}
                    href="/books/audit"
                    onClick={() => setMobileOpen(false)}
                    startIcon={<Sparkles size={16} />}
                    fullWidth
                    sx={{
                      borderRadius: '12px',
                      bgcolor: DP_COLORS.emerald,
                      color: '#FFFFFF',
                      py: 1,
                      fontWeight: 800,
                    }}
                  >
                    Free Audit
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    component={Link}
                    href="/books"
                    onClick={() => setMobileOpen(false)}
                    startIcon={<BookOpen size={16} />}
                    fullWidth
                    sx={{
                      borderRadius: '12px',
                      border: '1px solid rgba(22,33,29,0.14)',
                      color: DP_COLORS.ink,
                      py: 1,
                      fontWeight: 700,
                    }}
                  >
                    Books
                  </Button>
                  <Button
                    component={Link}
                    href="/join"
                    onClick={() => setMobileOpen(false)}
                    fullWidth
                    sx={{
                      borderRadius: '12px',
                      bgcolor: DP_COLORS.deepForest,
                      color: '#FFFFFF',
                      py: 1,
                      fontWeight: 800,
                    }}
                  >
                    Investor Login
                  </Button>
                </>
              )}
            </Stack>
          </Box>
        </Collapse>
      </Box>
    </>
  );
}
