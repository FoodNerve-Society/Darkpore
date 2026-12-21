export type LearnContentScope = 'foodnerve_core' | 'book_project' | 'standalone';

export type BookSpinoffFormat =
  | 'masterclass'
  | 'documentary'
  | 'short_form'
  | 'long_form'
  | 'guide';

export type LearnContentTypeKey =
  | 'article'
  | 'video'
  | 'class'
  | 'livestream'
  | 'report';

export interface SelectableBookOrProjectOption {
  id: string;
  slug: string;
  title: string;
  tier: string;
  chapters: Array<{ number: number; title: string }>;
}

export interface PublicBookSpinoffItem {
  id: string;
  slug: string;
  type: LearnContentTypeKey;
  status: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  authorName: string;
  authorAvatarUrl: string | null;
  chapterNumber: number | null;
  spinoffFormat: BookSpinoffFormat | null;
  isPaid: boolean;
  costNP: number | null;
  duration: string | null;
  readTime: string | null;
  videoUrl: string | null;
  pdfUrl: string | null;
  scheduledFor: string | null;
  createdAt: string;
}

export interface LearnScopeOption {
  value: LearnContentScope;
  label: string;
  shortLabel: string;
  description: string;
  icon: string;
}

export interface SpinoffFormatOption {
  value: BookSpinoffFormat;
  label: string;
  pluralLabel: string;
  helper: string;
  recommendedTypes: LearnContentTypeKey[];
  defaultType: LearnContentTypeKey;
}

export const VALID_LEARN_SCOPES: readonly LearnContentScope[] = [
  'foodnerve_core',
  'book_project',
  'standalone',
] as const;

export const VALID_SPINOFF_FORMATS: readonly BookSpinoffFormat[] = [
  'masterclass',
  'documentary',
  'short_form',
  'long_form',
  'guide',
] as const;

export const LEARN_SCOPE_OPTIONS: readonly LearnScopeOption[] = [
  {
    value: 'foodnerve_core',
    label: 'FoodNerve Core',
    shortLabel: 'Core Insights',
    description: 'Publish to main food and farming topics, challenges, and markets.',
    icon: 'sprout',
  },
  {
    value: 'book_project',
    label: 'Book / Project Material',
    shortLabel: 'Book or Project',
    description: 'Link directly to a FoodNerve book or project page and optional chapter.',
    icon: 'book',
  },
  {
    value: 'standalone',
    label: 'Standalone',
    shortLabel: 'Standalone',
    description: 'Share a general story or lesson without farming tags or crop labels.',
    icon: 'file',
  },
] as const;

export const SPINOFF_FORMAT_OPTIONS: readonly SpinoffFormatOption[] = [
  {
    value: 'masterclass',
    label: 'Masterclass',
    pluralLabel: 'Masterclasses',
    helper: 'Live or recorded teaching session with clear lessons.',
    recommendedTypes: ['class', 'livestream'],
    defaultType: 'class',
  },
  {
    value: 'documentary',
    label: 'Documentary',
    pluralLabel: 'Documentaries',
    helper: 'Full video story or field film tied to this work.',
    recommendedTypes: ['video'],
    defaultType: 'video',
  },
  {
    value: 'short_form',
    label: 'Short-Form Clip',
    pluralLabel: 'Short-Form',
    helper: 'Quick 1 to 5 minute video clip with one sharp takeaway.',
    recommendedTypes: ['video'],
    defaultType: 'video',
  },
  {
    value: 'long_form',
    label: 'Long-Form Briefing',
    pluralLabel: 'Long-Form',
    helper: 'In-depth written story, essay, or research breakdown.',
    recommendedTypes: ['article'],
    defaultType: 'article',
  },
  {
    value: 'guide',
    label: 'Guide',
    pluralLabel: 'Guides',
    helper: 'Practical step-by-step playbook or downloadable PDF workbook.',
    recommendedTypes: ['article', 'report'],
    defaultType: 'article',
  },
] as const;

const LEARN_SCOPE_SET = new Set<string>(VALID_LEARN_SCOPES);
const SPINOFF_FORMAT_SET = new Set<string>(VALID_SPINOFF_FORMATS);

export function normalizeLearnScope(raw?: string | null): LearnContentScope {
  const cleaned = (raw || '').trim().toLowerCase();
  if (LEARN_SCOPE_SET.has(cleaned)) {
    return cleaned as LearnContentScope;
  }
  return 'foodnerve_core';
}

export function normalizeSpinoffFormat(
  raw?: string | null,
): BookSpinoffFormat | null {
  const cleaned = (raw || '').trim().toLowerCase();
  if (SPINOFF_FORMAT_SET.has(cleaned)) {
    return cleaned as BookSpinoffFormat;
  }
  return null;
}

export function getSpinoffFormatLabel(fmt?: string | null): string {
  const normalized = normalizeSpinoffFormat(fmt);
  if (!normalized) return 'Learning Material';
  const match = SPINOFF_FORMAT_OPTIONS.find((item) => item.value === normalized);
  return match ? match.label : 'Learning Material';
}

export function isCropFreeTaxonomy(params: {
  contentScope?: string | null;
  category?: string | null;
}): boolean {
  const scope = normalizeLearnScope(params.contentScope);
  if (scope !== 'foodnerve_core') {
    return true;
  }

  const normalizedCategory = (params.category || '')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-');

  return normalizedCategory === 'people' || normalizedCategory === 'people-talent';
}

export function shouldSyncLearnCalendarEvent(params: {
  contentScope?: string | null;
  type?: string | null;
  targetDate?: Date | string | null;
  hasExplicitTargetDate?: boolean;
}): boolean {
  const scope = normalizeLearnScope(params.contentScope);
  if (scope !== 'book_project') {
    return true;
  }

  const normalizedType = (params.type || '').trim().toLowerCase();
  if (normalizedType !== 'livestream' && normalizedType !== 'class') {
    return false;
  }

  if (params.hasExplicitTargetDate === false) {
    return false;
  }

  if (!params.targetDate) {
    return false;
  }

  const parsedDate =
    params.targetDate instanceof Date
      ? params.targetDate
      : new Date(params.targetDate);

  return !Number.isNaN(parsedDate.getTime());
}

export interface EmbedVideoInfo {
  kind: 'youtube' | 'vimeo' | 'direct' | 'external';
  embedUrl: string;
}

const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i;

export function extractEmbedVideoInfo(
  url?: string | null,
): EmbedVideoInfo | null {
  const cleaned = (url || '').trim();
  if (!cleaned) return null;

  if (cleaned.startsWith('/')) {
    return {
      kind: DIRECT_VIDEO_EXT_RE.test(cleaned) ? 'direct' : 'external',
      embedUrl: cleaned,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const pathname = parsed.pathname;

  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId: string | null = null;
    if (host === 'youtu.be') {
      videoId = pathname.split('/').filter(Boolean)[0] || null;
    } else if (pathname === '/watch') {
      videoId = parsed.searchParams.get('v');
    } else {
      const match = pathname.match(/^\/(embed|shorts|live)\/([^/?#]+)/i);
      if (match) {
        videoId = match[2];
      }
    }

    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
      };
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = pathname.match(/\/(?:video\/)?(\d{5,15})(?:\/|$)/);
    if (match) {
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
      };
    }
  }

  if (
    DIRECT_VIDEO_EXT_RE.test(pathname) ||
    pathname.includes('/video/upload/')
  ) {
    return {
      kind: 'direct',
      embedUrl: cleaned,
    };
  }

  return {
    kind: 'external',
    embedUrl: cleaned,
  };
}
