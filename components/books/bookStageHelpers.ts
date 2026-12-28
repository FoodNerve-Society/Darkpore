export type BookReleaseStage = 'planning' | 'writing' | 'dated' | 'published';

export interface BookReleaseStageInfo {
  stage: BookReleaseStage;
  badgeLabel: string;
  daysUntilLaunch: number | null;
  coverFooter: string;
  heroCtaLabel: string;
  defaultTab: 'activity' | 'chapters';
}

const MS_PER_DAY = 86_400_000;

const LAUNCH_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const COVER_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function getBookReleaseStage(input: {
  status: string;
  launchDate?: string | null;
}): BookReleaseStageInfo {
  if (input.status === 'planning') {
    return {
      stage: 'planning',
      badgeLabel: 'Still in planning',
      daysUntilLaunch: null,
      coverFooter: 'In Planning',
      heroCtaLabel: 'Notify me',
      defaultTab: 'chapters',
    };
  }

  if (input.status === 'completed') {
    return {
      stage: 'published',
      badgeLabel: 'Out now',
      daysUntilLaunch: null,
      coverFooter: 'First Edition',
      heroCtaLabel: 'Get your copy',
      defaultTab: 'chapters',
    };
  }

  const rawDate = input.launchDate?.trim();
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      const now = new Date();
      const todayUtcMs = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      );
      const launchDayUtcMs = Date.UTC(
        parsed.getUTCFullYear(),
        parsed.getUTCMonth(),
        parsed.getUTCDate()
      );

      if (launchDayUtcMs >= todayUtcMs) {
        const daysUntilLaunch = Math.max(
          0,
          Math.ceil((parsed.getTime() - now.getTime()) / MS_PER_DAY)
        );
        return {
          stage: 'dated',
          badgeLabel: `Launching ${LAUNCH_DATE_FORMATTER.format(parsed)}`,
          daysUntilLaunch,
          coverFooter: COVER_MONTH_FORMATTER.format(parsed),
          heroCtaLabel: 'Pre-order or sponsor',
          defaultTab: 'activity',
        };
      }
    }
  }

  return {
    stage: 'writing',
    badgeLabel: 'Launching soon',
    daysUntilLaunch: null,
    coverFooter: 'Launching Soon',
    heroCtaLabel: 'Reserve a copy',
    defaultTab: 'activity',
  };
}

const HERO_POST_LAUNCH_WINDOW_DAYS = 30;

export function isBookEligibleForHeroSlideshow(input: {
  status: string;
  launchDate?: string | Date | null;
  now?: Date;
}): boolean {
  const status = String(input.status || '').trim().toLowerCase();
  if (status === 'planning') return false;
  if (status !== 'completed') return true;

  if (!input.launchDate) return false;
  if (typeof input.launchDate === 'string' && !input.launchDate.trim()) return false;

  const parsedLaunch =
    input.launchDate instanceof Date ? input.launchDate : new Date(input.launchDate);
  if (Number.isNaN(parsedLaunch.getTime())) return false;

  const now = input.now ?? new Date();
  return now.getTime() <= parsedLaunch.getTime() + HERO_POST_LAUNCH_WINDOW_DAYS * MS_PER_DAY;
}
