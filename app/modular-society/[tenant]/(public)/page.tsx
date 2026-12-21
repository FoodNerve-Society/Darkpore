import React from 'react';
import { Box, Typography, Container } from '@mui/material';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getTenantConfig } from '@/lib/cms';
import HandshakeIcon from '@mui/icons-material/Handshake';
import ContactsIcon from '@mui/icons-material/Contacts';
import SchoolIcon from '@mui/icons-material/School';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import SocietyHero from './components/SocietyHero';
import SocietyNavigation from './components/SocietyNavigation';
import PublicIcon from '@mui/icons-material/Public';
const pillars = [
  {
    title: 'Trade',
    icon: HandshakeIcon,
    accent: '#10b981', // Emerald
    desc: 'Trade with operators who have been checked. Swap harvests, inputs, and supply routes.',
    stat: 'Vetted Exchange',
    link: '/join',
    imageUrl: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?q=80&w=800&auto=format&fit=crop',
  },
  {
    title: 'Meet',
    icon: ContactsIcon,
    accent: '#6366f1', // Indigo
    desc: 'Answer the Daily Spark each day. Then work through the 25-Question Crucible with your team.',
    stat: 'Daily Spark & Crucible',
    link: '/join',
    imageUrl: '/images/society/about-hero.png',
  },
  {
    title: 'Learn',
    icon: SchoolIcon,
    accent: '#f59e0b', // Amber
    desc: 'Read primary-source field briefs. Join classes taught by people who do the work.',
    stat: 'Field Briefs & Classes',
    link: '/about',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop',
  },
  {
    title: 'Support',
    icon: AttachMoneyIcon,
    accent: '#ec4899', // Pink
    desc: 'Back a book or project with your time, data, intros, and tools. Money is not the only way in.',
    stat: 'Books & Projects',
    link: '/support',
    imageUrl: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?q=80&w=800&auto=format&fit=crop',
  },
];

const partners = [
  "Books & Research Desk", "The Daily Spark", "25-Question Crucible", "Writers Residency", "Primary-Source Briefs", "Global South Fellowship"
];

export default async function SocietyPublicHomepage() {
  const headersList = await headers();
  const tenantId = headersList.get('x-tenant-id') || 'food';
  const tenant = getTenantConfig(tenantId);
  const content = tenant.org.homepage;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#f2f7f1',
        color: '#0f2414',
        pb: 12,
        overflow: 'hidden',
      }}
    >
      <style suppressHydrationWarning>{`
        @keyframes scrollMarquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(60px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes animTrade {
          0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
          70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
        @keyframes animMeet {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes animLearn {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes animSupport {
          0%, 100% { transform: scale(1); }
          15% { transform: scale(1.2); }
          30% { transform: scale(1); }
          45% { transform: scale(1.2); }
          45% { transform: scale(1.2); }
        }
        @keyframes bgShift {
          0% { background-position: 0% 0%, 0% 0%, 0 0, 0 0; }
          100% { background-position: 100% 100%, -100% -100%, 40px 40px, 40px 40px; }
        }
      `}</style>

      {/* Royal Society Inspired Hero Section */}
      <SocietyNavigation />
      <SocietyHero 
          boardData={{
              displayName: 'FoodNerve Society',
              tagline: content.heroHeadline,
              publicPageSettings: { valueProposition: content.heroSubheadline }
          }} 
          updates={[
            {
                id: 'act_1',
                userName: 'Society member',
                avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'Today',
                tab: 'MEET',
                action: 'answered the Daily Spark question',
                gradient: `linear-gradient(135deg, #6366f1 0%, #4338ca 100%)`,
                icon: ContactsIcon
            },
            {
                id: 'act_2',
                userName: 'Crucible team',
                avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'MEET',
                action: 'voted on a 25-Question Crucible answer',
                gradient: `linear-gradient(135deg, #6366f1 0%, #4338ca 100%)`,
                icon: ContactsIcon
            },
            {
                id: 'act_3',
                userName: 'Books & Projects desk',
                avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'SUPPORT',
                action: 'opened a research slot for a new book',
                gradient: `linear-gradient(135deg, #ec4899 0%, #be185d 100%)`,
                icon: AttachMoneyIcon
            },
            {
                id: 'act_4',
                userName: 'Field desk',
                avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'LEARN',
                action: 'published a primary-source field brief',
                gradient: `linear-gradient(135deg, #f59e0b 0%, #b45309 100%)`,
                icon: SchoolIcon
            },
            {
                id: 'act_5',
                userName: 'New contributor',
                avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'Today',
                tab: 'PROFILE',
                action: 'verified their contributor profile',
                gradient: `linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)`,
                icon: PublicIcon
            },
            {
                id: 'act_6',
                userName: 'Writers Residency',
                avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'LEARN',
                action: 'shared a draft chapter for review',
                gradient: `linear-gradient(135deg, #f59e0b 0%, #b45309 100%)`,
                icon: SchoolIcon
            },
            {
                id: 'act_7',
                userName: 'Society member',
                avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'Today',
                tab: 'MEET',
                action: 'liked a Daily Spark response',
                gradient: `linear-gradient(135deg, #6366f1 0%, #4338ca 100%)`,
                icon: ContactsIcon
            },
            {
                id: 'act_8',
                userName: 'Vetted Exchange',
                avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'TRADE',
                action: 'welcomed a newly vetted operator',
                gradient: `linear-gradient(135deg, #10b981 0%, #047857 100%)`,
                icon: HandshakeIcon
            },
            {
                id: 'act_9',
                userName: 'Project team',
                avatarUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'This week',
                tab: 'SUPPORT',
                action: 'asked for data and intros, not cash',
                gradient: `linear-gradient(135deg, #ec4899 0%, #be185d 100%)`,
                icon: AttachMoneyIcon
            },
            {
                id: 'act_10',
                userName: 'Society member',
                avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
                timeAgo: 'Today',
                tab: 'PROFILE',
                action: 'added field experience to their profile',
                gradient: `linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)`,
                icon: PublicIcon
            }
          ]} 
      />

      {/* Social Proof Marquee */}
      <Box sx={{ 
          py: { xs: 4, md: 5 }, 
          borderBottom: '1px solid rgba(27, 94, 32, 0.08)', 
          background: 'linear-gradient(to right, rgba(255,255,255,0.95), rgba(255,255,255,0.8), rgba(255,255,255,0.95))', 
          backdropFilter: 'blur(10px)',
          overflow: 'hidden' 
        }}>
        <Typography variant="overline" sx={{ textAlign: 'center', display: 'block', mb: 3, color: 'rgba(15, 36, 20, 0.5)', fontWeight: 900, letterSpacing: 3 }}>
          FOUR SPACES, ONE FELLOWSHIP
        </Typography>
        <Box sx={{ display: 'flex', width: 'max-content', alignItems: 'center', animation: 'scrollMarquee 40s linear infinite' }}>
          {[...partners, ...partners].map((partner, idx) => (
            <Typography key={idx} sx={{ 
                flexShrink: 0,
                whiteSpace: 'nowrap',
                px: { xs: 3, md: 5 },
                fontSize: { xs: '1.2rem', md: '1.6rem' }, 
                fontWeight: 900, 
                color: 'transparent',
                WebkitTextStroke: '1px rgba(15, 36, 20, 0.2)', // Premium outline text
                letterSpacing: '1px' 
            }}>
              {partner}
            </Typography>
          ))}
        </Box>
      </Box>

      {/* Grid of the Four Pillars */}
      <Container maxWidth="xl" sx={{ mt: { xs: 10, md: 16 } }}>
        <Box sx={{ textAlign: 'center', mb: { xs: 8, md: 12 } }}>
          <Typography
            variant="h2"
            sx={{
              fontWeight: 900,
              color: '#0f2414',
              letterSpacing: '-0.03em',
              fontSize: { xs: '2.5rem', md: '4rem' },
              mb: 2
            }}
          >
            The Ecosystem
          </Typography>
          <Typography variant="h6" sx={{ color: 'rgba(15, 36, 20, 0.6)', fontWeight: 400, maxWidth: '600px', mx: 'auto' }}>
            Four living spaces for the fellowship. Trade with vetted peers. Meet and test ideas. Learn from field briefs. Back books and projects.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
            gap: { xs: 4, xl: 6 },
            px: { xs: 2, lg: 4 }
          }}
        >
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            
            // Assign specific animation based on pillar
            let iconAnimation = 'none';
            if (pillar.title === 'Trade') iconAnimation = 'animTrade 2s infinite';
            if (pillar.title === 'Meet') iconAnimation = 'animMeet 3s ease-in-out infinite';
            if (pillar.title === 'Learn') iconAnimation = 'animLearn 10s linear infinite';
            if (pillar.title === 'Support') iconAnimation = 'animSupport 1.5s infinite';

            return (
              <Link key={idx} href={pillar.link} style={{ textDecoration: 'none' }}>
                <Box
                  sx={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    bgcolor: 'rgba(255, 255, 255, 0.7)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.5)',
                    borderRadius: '28px',
                    overflow: 'hidden',
                    opacity: 0, // Starts invisible for cascade
                    animation: `slideUpFade 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards`,
                    animationDelay: `${idx * 0.15}s`, // Cascade delay
                    cursor: 'pointer',
                    boxShadow: '0 10px 40px rgba(15, 36, 20, 0.03)',
                    transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.5s, background 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-12px)',
                      boxShadow: `0 30px 60px rgba(15, 36, 20, 0.08), 0 0 0 2px ${pillar.accent}`,
                      bgcolor: 'rgba(255,255,255,0.95)',
                      '& .pillar-image': { transform: 'scale(1.08)' },
                      '& .pillar-overlay': { opacity: 0.2 },
                    },
                  }}
                >
                  <Box
                    className="pillar-image"
                    sx={{
                      height: '240px',
                      background: `url(${pillar.imageUrl}) center/cover`,
                      transition: 'transform 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                  <Box
                    className="pillar-overlay"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '240px',
                      background: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.6) 100%)`,
                      opacity: 0.8,
                      transition: 'opacity 0.5s',
                    }}
                  />
                  <Box sx={{ p: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <Box
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        bgcolor: `${pillar.accent}15`,
                        color: pillar.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 3,
                        animation: iconAnimation,
                        transformOrigin: 'center center',
                      }}
                    >
                        <Icon sx={{ fontSize: 28 }} />
                      </Box>
                      <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f2414', letterSpacing: '-1px' }}>
                        {pillar.title}
                      </Typography>

                    <Typography variant="body1" sx={{ color: 'rgba(15, 36, 20, 0.6)', lineHeight: 1.7, mb: 4, flexGrow: 1, fontSize: '1.05rem' }}>
                      {pillar.desc}
                    </Typography>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 3, borderTop: '1px solid rgba(15, 36, 20, 0.08)' }}>
                      <Typography variant="caption" sx={{ color: pillar.accent, fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1 }}>
                        {pillar.stat}
                      </Typography>
                      <Typography sx={{ color: '#0f2414', fontWeight: 900, fontSize: '1.2rem' }}>→</Typography>
                    </Box>
                  </Box>
                </Box>
              </Link>
            );
          })}
        </Box>
      </Container>
    </Box>
  );
}
