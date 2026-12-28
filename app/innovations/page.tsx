import React from 'react';

export const revalidate = 60;
import { Box } from '@mui/material';
import { headers } from 'next/headers';
import { getTenantConfig } from '@/lib/cms';
import CommandCenterHero from './components/CommandCenterHero';
import SocietyGatewayCTA from './components/SocietyGatewayCTA';
import Swimlane from './components/Swimlane';
import EmailCaptureTrigger from './components/EmailCaptureTrigger';
import { prisma } from '@/lib/db/client';
import { isBookEligibleForHeroSlideshow } from '@/components/books/bookStageHelpers';

export default async function InnovationsHomepage() {
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const tenantId = rawTenantId.includes('energy') ? 'energy' : 'food'; // Normalized
  const tenant = getTenantConfig(tenantId);
  // Fetch Today's Calendar Events for the Hero Slider
  let marqueeItems: any[] = [];
  try {
    const { fetchCalendarEvents } = await import('@/lib/actions/calendar');
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const result = await fetchCalendarEvents({
      tenantId: 'foodnerve',
      startDate: todayStart.toISOString(),
      endDate: todayEnd.toISOString(),
      limit: 10
    });

    if (result.success && result.events) {
      marqueeItems = result.events.map(evt => ({
        ...evt,
        categoryLabel: evt.sourceType === 'job' ? 'DEADLINE' : evt.sourceType === 'livestream' ? 'LIVESTREAM' : evt.category?.toUpperCase() || 'EVENT',
        startDate: evt.date,
        endDate: evt.endDate,
        imageUrl: evt.imageUrl || "https://images.unsplash.com/photo-1591696205602-2f950c417cb9?auto=format&fit=crop&q=80&w=800", // Fallback imagery
      }));
    }
  } catch (e) {
    console.warn("SERVER LOG - Failed to fetch today's calendar events.", e);
  }

  // We no longer inject fake/mocked data if marqueeItems is empty.
  // The frontend component handles the empty array gracefully by rendering a STANDBY state.

  // Fetch recent learning materials directly from the database
  let recentIntelligence: any[] = [];
  try {
    const recentLC = await prisma.learnContent.findMany({
      where: {
        OR: [
          { status: 'published' },
          { type: 'livestream', status: 'scheduled' }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        article: {
          include: {
            blocks: {
              orderBy: { orderIndex: 'asc' }
            }
          }
        },
        livestream: true,
      }
    });

    recentIntelligence = recentLC.map((lc: any) => {
      // Find the first image block to use as thumbnail
      const imageBlock = lc.article?.blocks?.find((b: any) => b.type === 'image' && b.payload?.url);
      const fallbackLivestreamThumb = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80';
      const scheduledDate = lc.livestream?.scheduledFor || lc.targetDate;
      const formattedDate = scheduledDate ? new Date(scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
      return {
        id: lc.id,
        challengeId: lc.challengeId || 'global',
        subcategoryId: lc.subcategory || 'general',
        slug: lc.slug,
        title: lc.title,
        type: lc.type, // 'article', 'video', 'class', 'livestream'
        thumbnailUrl: lc.thumbnailUrl || imageBlock?.payload?.url || (lc.type === 'livestream' ? fallbackLivestreamThumb : '/images/default-thumbnail.jpg'),
        author: lc.authorName || 'Society Architect',
        dateAdded: lc.createdAt,
        readTime: lc.type === 'livestream' ? (formattedDate ? `UPCOMING • ${formattedDate}` : 'Watch Live') : (lc.type === 'video' ? 'Watch' : '5 min read'),
        link: lc.type === 'livestream' ? `/learn/livestream/${lc.id}` : `/learn/article/${lc.slug}`,
        blocks: lc.article?.blocks || []
      };
    });

    if (recentIntelligence.length === 0) {
      // Do not fallback to mock data, just show the empty state skeleton
      // so the user knows there is no real data yet.
    }
  } catch {
    console.warn("SERVER LOG - Database connection failed, returning empty intelligence.");
  }

  // Fetch real database stats for the Hero
  let statsObj = { articles: 0, livestreams: 0, jobs: 0, missions: 0, users: 0 };
  let userCount = 12500;

  try {
    const [uCount, articlesCount, livestreamsCount, jobsCount, missionsCount] = await Promise.all([
      prisma.user.count(),
      prisma.learnContent.count({ where: { status: 'published' } }),
      prisma.learnContent.count({ where: { type: 'livestream', status: { in: ['published', 'scheduled'] } } }),
      prisma.tradeListing.count({ where: { category: { in: ['jobs', 'job', 'volunteer', 'internship', 'internships'] }, status: 'active' } }),
      prisma.campaign.count({ where: { status: { in: ['active_deployment', 'funding', 'published', 'completed', 'planning'] } } })
    ]);
    
    statsObj = { articles: articlesCount, livestreams: livestreamsCount, jobs: jobsCount, missions: missionsCount, users: uCount };
    userCount = uCount;
  } catch {
    console.warn("SERVER LOG - Failed to fetch hero stats from DB.");
  }

  console.log("SERVER LOG - Normalized Tenant ID:", tenantId);
  console.log("SERVER LOG - Recent Intelligence count:", recentIntelligence.length);

  // Fetch Live Books & Projects (Active Deployments)
  let activeDeployments: any[] = [];
  try {
    const rawCampaigns = await prisma.campaign.findMany({
      where: { status: { in: ['active_deployment', 'funding', 'published', 'completed', 'planning'] } },
      include: { organizer: true },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 6
    });

    // Pin active pre-launch / 30-day-post-launch books onto Today's hero slideshow only
    const eligibleHeroBooks = rawCampaigns.filter(
      (c: any) =>
        (c.tier || '').toLowerCase() === 'book' &&
        isBookEligibleForHeroSlideshow({
          status: c.status,
          launchDate: c.launchDate,
        })
    );

    if (eligibleHeroBooks.length > 0) {
      const bookKeys = new Set<string>();
      for (const b of eligibleHeroBooks) {
        if (b.id) bookKeys.add(String(b.id).toLowerCase());
        if (b.slug) bookKeys.add(String(b.slug).toLowerCase());
      }

      const remainingEvents = marqueeItems.filter((evt: any) => {
        const evtSourceId = String(evt?.sourceId || '').toLowerCase();
        const evtSlug = String(evt?.slug || '').toLowerCase();
        const evtId = String(evt?.id || '').toLowerCase();
        const evtLinkTail = String(evt?.link || '').split('/').pop()?.toLowerCase() || '';
        return !(
          (evtSourceId && bookKeys.has(evtSourceId)) ||
          (evtSlug && bookKeys.has(evtSlug)) ||
          (evtId && bookKeys.has(evtId)) ||
          (evtLinkTail && bookKeys.has(evtLinkTail))
        );
      });

      const pinnedHeroBooks = eligibleHeroBooks.map((c: any) => {
        const slugOrId = c.slug || c.id;
        return {
          id: c.id,
          sourceId: c.id,
          sourceType: 'campaign',
          categoryLabel: 'BOOK',
          slug: slugOrId,
          link: `/books/${slugOrId}`,
          title: c.title,
          imageUrl: c.imageUrl,
          launchDate: c.launchDate ? new Date(c.launchDate).toISOString() : null,
          status: c.status,
          organizationName: c.organizer?.name || 'FoodNerve Press',
        };
      });

      marqueeItems = [...pinnedHeroBooks, ...remainingEvents];
    }

    // Map to the ShowcaseCarousel & Swimlane props format
    activeDeployments = rawCampaigns.map((c: any) => {
      const normalizedTier = (c.tier || '').toLowerCase();
      const isBook = normalizedTier === 'book';
      const slugOrId = c.slug || c.id;
      const displayType =
        isBook
          ? 'Book'
          : normalizedTier === 'initiative'
            ? 'Initiative'
            : normalizedTier === 'innovation'
              ? 'Innovation'
              : 'Venture';

      return {
        id: c.id,
        slug: slugOrId,
        status: c.status,
        launchDate: c.launchDate ? new Date(c.launchDate).toISOString() : null,
        title: c.title,
        description: c.subtitle || c.description,
        imageUrl:
          c.imageUrl ||
          (isBook
            ? '/images/writers-workspace.png'
            : 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&q=80&w=1000'),
        type: displayType,
        origin: c.originTag || (isBook ? 'FoodNerve Flagship' : 'FoodNerve Society'),
        operator: {
          name: c.organizer?.name || 'FoodNerve Desk',
          avatarUrl: c.organizer?.avatarUrl || '/images/default-avatar.png'
        },
        traction:
          c.status === 'planning'
            ? 'Still in planning'
            : c.tractionMetric || (isBook ? 'Open Chapter Ledger' : 'Active Project'),
        link: isBook ? `/books/${slugOrId}` : `/projects/${slugOrId}`
      };
    });
  } catch (e) {
    console.warn("SERVER LOG - Failed to fetch active deployments from DB.", e);
  }

  // Fetch Live Jobs & Volunteering Opportunities
  let activeOpportunities: any[] = [];
  try {
    const rawListings = await prisma.tradeListing.findMany({
      where: { 
        category: { in: ['jobs', 'job', 'volunteer', 'internship', 'internships'] },
        status: 'active'
      },
      include: { postedBy: true, organization: true },
      take: 20,
      orderBy: { postedAt: 'desc' }
    });
    
    activeOpportunities = rawListings.map((l: any) => {
        const isVolunteer = l.category === 'volunteer';
        const isInternship = l.category === 'internship' || l.category === 'internships';
        const typeLabel = isVolunteer ? 'Volunteering' : isInternship ? 'Internships' : 'Jobs';
        const companyLogo = l.organization?.logoUrl || l.postedBy?.avatarUrl || '';
        const authorName = l.organization?.name || l.postedBy?.name || 'FoodNerve Network';
        const compDisplay = isVolunteer ? `${l.npReward || 'Earn'} NP` : (l.priceOrAsk || 'Competitive Salary');

        return {
          id: l.id,
          title: l.title,
          type: typeLabel,
          imageUrl: l.imageUrl || '/images/default-thumbnail.jpg',
          companyLogo,
          author: authorName,
          locationOrSalary: l.location || 'Pan-African Operations',
          metric: compDisplay,
          link: `/careers/${l.id}`
        };
      });
  } catch (e) {
    console.warn("SERVER LOG - Failed to fetch trade listings from DB.", e);
  }

  // ── HYBRID RANKING HIERARCHY FOR EDITORIAL HERO (VERSION B) ───────
  let editorialFeaturedStory: any | null = null;
  let editorialTopStories: any[] = [];

  try {
    const publishedArticles = await prisma.learnContent.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        article: {
          include: {
            blocks: { orderBy: { orderIndex: 'asc' } }
          }
        }
      }
    });

    if (publishedArticles.length > 0) {
      const scoredArticles = publishedArticles.map((lc: any) => {
        const firstImgBlock = lc.article?.blocks?.find((b: any) => b.type === 'image' && b.payload?.url);
        const imgUrl = lc.thumbnailUrl || firstImgBlock?.payload?.url || 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&q=80&w=1200';

        const likes = lc.likes || 0;
        const views = lc.views || 0;
        const isVerifiedBonus = lc.isVerified ? 500 : 0;
        const isHighImportance = lc.timeframe === 'high' || lc.category === 'featured';

        // Ranking score formula: Admin High Priority (10000) > Verified (500) + Likes*3 + Views
        const score = (likes * 3) + views + isVerifiedBonus + (isHighImportance ? 10000 : 0);

        let tags: string[] = [];
        try {
          if (lc.article?.blocks && lc.article.blocks.length > 0) {
            tags = lc.article.blocks.map((b: any) => {
              try {
                const payload = typeof b.content === 'string' ? JSON.parse(b.content) : b.content;
                let textVal = '';
                if (b.blockType === 'subheading') textVal = payload?.text;
                else if (b.blockType === 'exec_summary') textVal = payload?.point1 || payload?.point2;
                else if (b.blockType === 'highlight_card') textVal = payload?.caption || payload?.label;
                else if (b.blockType === 'core_interactive') textVal = payload?.heading;
                else if (b.blockType === 'myth_fact') textVal = payload?.pairs?.[0]?.myth || payload?.pairs?.[0]?.fact;
                else if (b.blockType === 'pull_quote') textVal = payload?.quote;
                else if (b.blockType === 'live_poll') textVal = payload?.question;
                else if (b.blockType === 'strategic_directive') textVal = payload?.urgencyLevel || payload?.point1;

                if (typeof textVal === 'string' && textVal.trim().length > 0) {
                  const clean = textVal.replace(/<[^>]*>?/gm, '').trim();
                  return clean.length > 45 ? clean.substring(0, 42) + '...' : clean;
                }
              } catch {}
              // Do not fallback to block name, so we don't just see "IMAGE"
              return null;
            }).filter((t: any) => t && t.length > 3);
          }
        } catch {}

        return {
          id: lc.id,
          type: lc.type === 'livestream' ? 'Live' : lc.type === 'video' ? 'Video' : 'Article',
          title: lc.title,
          summary: lc.description,
          imageUrl: imgUrl,
          authorName: lc.authorName || 'FoodNerve Editorial',
          authorAvatarUrl: lc.authorAvatarUrl || '/images/default-avatar.png',
          readTime: lc.article?.readTime || '6 min read',
          categoryLabel: (lc.subcategory || lc.category || 'ANALYSIS').toUpperCase(),
          era: lc.timeframe || 'Present',
          link: lc.type === 'livestream' ? `/learn/livestream/${lc.id}` : `/learn/article/${lc.slug}`,
          score,
          createdAt: lc.createdAt,
          tags
        };
      });

      // Sort by score descending
      scoredArticles.sort((a, b) => b.score - a.score);

      editorialFeaturedStory = scoredArticles[0];
      editorialTopStories = scoredArticles.slice(1, 5);
    }
  } catch (e) {
    console.warn("SERVER LOG - Failed to fetch editorial ranked stories from DB.", e);
  }

  return (
    <Box sx={{ bgcolor: '#050505', minHeight: '100vh' }}>
      
      {/* ═══════════════════════════════════════════════════════════
          THE COMMAND CENTER HOMEPAGE
      ═══════════════════════════════════════════════════════════ */}
      <Box sx={{ bgcolor: '#ffffff' }}>
        <CommandCenterHero 
          globalAlerts={marqueeItems}
          stats={statsObj}
          tenantId={tenantId}
        />
      </Box>

      <Box sx={{ bgcolor: '#ffffff', py: 8 }}>
        {[
          { 
            id: 'lane-top-stories', 
            title: 'Top Stories', 
            color: '#dc2626', 
            newCount: 0,
            items: (editorialTopStories && editorialTopStories.length > 0)
              ? [editorialFeaturedStory, ...editorialTopStories].filter(Boolean).map((s: any) => ({
                  id: s.id,
                  type: s.type || 'Article',
                  title: s.title,
                  thumbnailUrl: s.imageUrl || 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&q=80&w=1200',
                  link: s.link,
                  authorOrOperator: s.authorName || 'FoodNerve Editorial',
                  authorAvatarUrl: s.authorAvatarUrl,
                  categoryLabel: s.categoryLabel || 'TOP STORY',
                  era: s.era || 'Present',
                  metaInfo: s.readTime || '5 min read',
                  dateAdded: s.createdAt,
                  tags: s.tags,
                }))
              : undefined
          },
          { id: 'lane-articles', title: 'Latest Articles', color: '#3b82f6', newCount: 0 },
          { id: 'lane-livestreams', title: 'Livestreams', color: '#f59e0b', newCount: 0 },
          { id: 'lane-jobs', title: 'Careers & Opportunities', color: '#10b981', newCount: 0 },
          { id: 'lane-missions', title: tenantId === 'energy' ? 'Missions' : 'Books & Projects', color: '#1b5e20', newCount: 0 }
        ].map((lane) => {
          if (lane.id === 'lane-top-stories') {
            return <Swimlane key={lane.id} lane={{ ...lane, newCount: lane.items?.length || 0, totalCount: statsObj.articles }} />;
          }
          if (lane.id === 'lane-articles') {
            const articleItems = recentIntelligence.filter((i: any) => i.type === 'article').map((i: any) => {
              let tags: string[] = [];
              if (i.blocks && i.blocks.length > 0) {
                tags = i.blocks.map((b: any) => {
                  try {
                    const payload = typeof b.content === 'string' ? JSON.parse(b.content) : b.content;
                    let textVal = '';
                    if (b.blockType === 'subheading') textVal = payload?.text;
                    else if (b.blockType === 'exec_summary') textVal = payload?.point1 || payload?.point2;
                    else if (b.blockType === 'highlight_card') textVal = payload?.caption || payload?.label;
                    else if (b.blockType === 'core_interactive') textVal = payload?.heading;
                    if (typeof textVal === 'string' && textVal.trim().length > 0) {
                      const clean = textVal.replace(/<[^>]*>?/gm, '').trim();
                      return clean.length > 45 ? clean.substring(0, 42) + '...' : clean;
                    }
                  } catch {}
                  return null;
                }).filter((t: any) => t && t.length > 3);
              }
              return {
                id: i.id,
                type: 'Article',
                title: i.title,
                authorOrOperator: i.author,
                metaInfo: i.readTime,
                dateAdded: i.dateAdded,
                thumbnailUrl: i.thumbnailUrl,
                link: i.link,
                tags: tags.length > 0 ? tags : ['🌾 System Intelligence', '📊 Field Report', '💡 Architecture'],
                categoryLabel: i.categoryLabel
              };
            });
            return <Swimlane key={lane.id} lane={{ ...lane, items: articleItems, newCount: articleItems.length, totalCount: statsObj.articles }} />;
          }
          if (lane.id === 'lane-livestreams') {
            const streamItems = recentIntelligence.filter((i: any) => i.type === 'livestream' || i.type === 'video').map((i: any) => ({
              id: i.id,
              type: i.type === 'livestream' ? 'Live' : 'Video',
              title: i.title,
              authorOrOperator: i.author,
              metaInfo: i.readTime,
              thumbnailUrl: i.thumbnailUrl,
              link: i.link,
              tags: ['🔴 Live Broadcast', '🎙️ Expert Panel', '📈 Strategy Session'],
              categoryLabel: i.categoryLabel
            }));
            return (
              <React.Fragment key={lane.id}>
                <EmailCaptureTrigger />
                <Swimlane lane={{ ...lane, items: streamItems, newCount: streamItems.length, totalCount: statsObj.livestreams }} />
              </React.Fragment>
            );
          }
          // Generate consolidated items for careers
          if (lane.id === 'lane-jobs') {
            const combinedItems = activeOpportunities.map((opp: any) => ({
              id: opp.id,
              type: opp.type,
              title: opp.title,
              authorOrOperator: opp.author,
              companyLogo: opp.companyLogo,
              locationOrSalary: opp.locationOrSalary,
              metaInfo: opp.metric,
              link: opp.link,
              thumbnailUrl: opp.imageUrl
            }));
            return <Swimlane key={lane.id} lane={{ ...lane, items: combinedItems, newCount: combinedItems.length, totalCount: statsObj.jobs || combinedItems.length }} />;
          }
          // Generate live Books & Projects items
          if (lane.id === 'lane-missions') {
            const missionItems = activeDeployments.map((dep: any) => ({
              id: dep.id,
              slug: dep.slug,
              status: dep.status,
              launchDate: dep.launchDate,
              type: dep.type || 'Project',
              title: dep.title,
              authorOrOperator: dep.operator?.name || 'FoodNerve Desk',
              organizationName: 'FoodNerve Books & Projects',
              categoryLabel: dep.type || 'Project',
              era: dep.origin || 'Active',
              metaInfo: dep.traction,
              thumbnailUrl: dep.imageUrl || '/images/writers-workspace.png',
              link: dep.link,
              tags: [
                dep.traction || (dep.status === 'planning' ? 'Still in planning' : 'In Active Research'),
                dep.type === 'Book' ? 'Explore Chapters & Team' : 'View Project Dossier'
              ]
            }));
            return <Swimlane key={lane.id} lane={{ ...lane, items: missionItems, newCount: missionItems.length, totalCount: statsObj.missions }} />;
          }
          return <Swimlane key={lane.id} lane={lane} />;
        })}
      </Box>

      {/* ═══════════════════════════════════════════════════════════
          SECTION 3: THE SOCIETY GATEWAY
          Light premium closer — the cross-domain hook focusing on Community
      ═══════════════════════════════════════════════════════════ */}
      <SocietyGatewayCTA userCount={userCount} tenantName={tenant.name} />

    </Box>
  );
}
