'use client';

import { useEffect, useState } from 'react';

export const FLAGSHIP_BOOK_COVER_URL = '/images/books/these-sons-shall-rise-fl1c.webp';

export interface BookTypewriterSlide {
  main: string;
  question: string;
  cta: string;
}

export interface BookCardTheme {
  id: string;
  barGradient: string;
  glowGradient: string;
  border: string;
  hoverBorder: string;
  hoverShadow: string;
  accent: string;
  accentSoft: string;
  ink: string;
  ctaBg: string;
  ctaInk: string;
  coverBase: string;
  coverScrim: string;
}

export const BOOK_THEMES: Record<string, BookCardTheme> = {
  twilightSunrise: {
    id: 'twilightSunrise',
    barGradient: 'linear-gradient(135deg, #211015 0%, #2E1519 54%, #3B1D15 100%)',
    glowGradient:
      'radial-gradient(ellipse 40% 120% at 20% 50%, rgba(249, 148, 62, 0.28) 0%, transparent 72%)',
    border: 'rgba(255, 236, 218, 0.14)',
    hoverBorder: 'rgba(249, 168, 92, 0.48)',
    hoverShadow:
      '0 34px 72px -24px rgba(33, 16, 21, 0.58), 0 12px 32px -12px rgba(217, 108, 42, 0.3)',
    accent: '#F9A85C',
    accentSoft: '#FDD7B0',
    ink: '#FDF8F4',
    ctaBg: '#FDF8F4',
    ctaInk: '#211015',
    coverBase: '#211015',
    coverScrim:
      'linear-gradient(180deg, rgba(33, 14, 20, 0.56) 0%, rgba(33, 14, 20, 0.18) 28%, rgba(33, 14, 20, 0) 48%, rgba(24, 12, 16, 0.5) 100%)',
  },
  terracottaClay: {
    id: 'terracottaClay',
    barGradient: 'linear-gradient(135deg, #25130E 0%, #341A13 56%, #422419 100%)',
    glowGradient:
      'radial-gradient(ellipse 40% 120% at 20% 50%, rgba(242, 166, 90, 0.26) 0%, transparent 72%)',
    border: 'rgba(254, 232, 214, 0.14)',
    hoverBorder: 'rgba(242, 166, 90, 0.46)',
    hoverShadow:
      '0 34px 72px -24px rgba(37, 19, 14, 0.56), 0 12px 32px -12px rgba(194, 98, 42, 0.28)',
    accent: '#F2A65A',
    accentSoft: '#FAD6AF',
    ink: '#FDF8F3',
    ctaBg: '#FDF8F3',
    ctaInk: '#25130E',
    coverBase: '#25130E',
    coverScrim:
      'linear-gradient(180deg, rgba(34, 17, 12, 0.76) 0%, rgba(34, 17, 12, 0.34) 30%, rgba(34, 17, 12, 0) 50%, rgba(34, 17, 12, 0.46) 100%)',
  },
  forestWorkshop: {
    id: 'forestWorkshop',
    barGradient: 'linear-gradient(135deg, #092017 0%, #103023 56%, #183E2D 100%)',
    glowGradient:
      'radial-gradient(ellipse 40% 120% at 20% 50%, rgba(110, 231, 183, 0.2) 0%, transparent 72%)',
    border: 'rgba(209, 250, 229, 0.14)',
    hoverBorder: 'rgba(110, 231, 183, 0.44)',
    hoverShadow:
      '0 34px 72px -24px rgba(9, 32, 23, 0.56), 0 12px 32px -12px rgba(16, 185, 129, 0.22)',
    accent: '#6EE7B7',
    accentSoft: '#B7F7DC',
    ink: '#F6FBF8',
    ctaBg: '#F6FBF8',
    ctaInk: '#092017',
    coverBase: '#092017',
    coverScrim:
      'linear-gradient(180deg, rgba(8, 28, 20, 0.74) 0%, rgba(8, 28, 20, 0.3) 30%, rgba(8, 28, 20, 0) 50%, rgba(8, 28, 20, 0.44) 100%)',
  },
  indigoHarvest: {
    id: 'indigoHarvest',
    barGradient: 'linear-gradient(135deg, #13172B 0%, #1D223C 56%, #2C2637 100%)',
    glowGradient:
      'radial-gradient(ellipse 40% 120% at 20% 50%, rgba(251, 191, 36, 0.22) 0%, transparent 72%)',
    border: 'rgba(224, 231, 255, 0.14)',
    hoverBorder: 'rgba(251, 191, 36, 0.44)',
    hoverShadow:
      '0 34px 72px -24px rgba(19, 23, 43, 0.58), 0 12px 32px -12px rgba(217, 119, 6, 0.24)',
    accent: '#FBBF24',
    accentSoft: '#FDE68A',
    ink: '#F8FAFC',
    ctaBg: '#F8FAFC',
    ctaInk: '#13172B',
    coverBase: '#13172B',
    coverScrim:
      'linear-gradient(180deg, rgba(16, 20, 40, 0.76) 0%, rgba(16, 20, 40, 0.32) 30%, rgba(16, 20, 40, 0) 50%, rgba(16, 20, 40, 0.46) 100%)',
  },
  plumEvening: {
    id: 'plumEvening',
    barGradient: 'linear-gradient(135deg, #21111C 0%, #2F1828 56%, #3D212A 100%)',
    glowGradient:
      'radial-gradient(ellipse 40% 120% at 20% 50%, rgba(245, 198, 170, 0.22) 0%, transparent 72%)',
    border: 'rgba(253, 232, 224, 0.14)',
    hoverBorder: 'rgba(245, 198, 170, 0.44)',
    hoverShadow:
      '0 34px 72px -24px rgba(33, 17, 28, 0.58), 0 12px 32px -12px rgba(190, 96, 118, 0.24)',
    accent: '#F5C6AA',
    accentSoft: '#FBE0CF',
    ink: '#FDF8F6',
    ctaBg: '#FDF8F6',
    ctaInk: '#21111C',
    coverBase: '#21111C',
    coverScrim:
      'linear-gradient(180deg, rgba(28, 14, 24, 0.76) 0%, rgba(28, 14, 24, 0.32) 30%, rgba(28, 14, 24, 0) 50%, rgba(28, 14, 24, 0.46) 100%)',
  },
};

export const FLAGSHIP_BOOK_SLIDES: BookTypewriterSlide[] = [
  {
    main: 'He won everything, yet felt completely lost.',
    question: 'How do you really know if a son is doing well?',
    cta: 'Find out',
  },
  {
    main: 'Great grades did not save our son.',
    question: 'What did they miss when they thought he was safe?',
    cta: 'See why',
  },
  {
    main: 'We called him lazy instead of asking.',
    question: 'How many good sons are we misreading right now?',
    cta: 'Look closer',
  },
  {
    main: 'He smiles at dinner, then shuts down.',
    question: 'Would you spot the signs before it is too late?',
    cta: 'Check now',
  },
];

const BOOK_CATALOG_PRESETS: Record<
  string,
  {
    coverUrl: string | null;
    coverObjectPosition?: string;
    theme: BookCardTheme;
    slides: BookTypewriterSlide[];
  }
> = {
  'these-sons-shall-rise': {
    coverUrl: FLAGSHIP_BOOK_COVER_URL,
    coverObjectPosition: 'center 42%',
    theme: BOOK_THEMES.twilightSunrise,
    slides: FLAGSHIP_BOOK_SLIDES,
  },
  'how-to-make-money-in-an-ai-world': {
    coverUrl: null,
    coverObjectPosition: 'center bottom',
    theme: BOOK_THEMES.forestWorkshop,
    slides: [
      {
        main: 'AI took the easy jobs fast.',
        question: 'What work still pays well when AI does the rest?',
        cta: 'Notify me',
      },
      {
        main: 'Free AI tools will not pay your bills.',
        question: 'How do real people turn AI into steady pay?',
        cta: 'Stay posted',
      },
    ],
  },
  'girl-run-hurry': {
    coverUrl: null,
    coverObjectPosition: 'center bottom',
    theme: BOOK_THEMES.plumEvening,
    slides: [
      {
        main: 'Wait too long and the door shuts.',
        question: 'When should a young woman stop waiting and move fast?',
        cta: 'Notify me',
      },
      {
        main: 'Good girls are told to wait their turn.',
        question: 'What happens when a girl runs before she feels ready?',
        cta: 'Stay posted',
      },
    ],
  },
};

const THEME_ROTATION = [
  BOOK_THEMES.twilightSunrise,
  BOOK_THEMES.terracottaClay,
  BOOK_THEMES.forestWorkshop,
  BOOK_THEMES.indigoHarvest,
  BOOK_THEMES.plumEvening,
];

export function resolveBookPresentation(
  slug: string | null | undefined,
  title: string | null | undefined,
  imageUrl?: string | null,
  fallbackIndex = 0
): {
  coverUrl: string | null;
  coverObjectPosition: string;
  theme: BookCardTheme;
  slides: BookTypewriterSlide[] | null;
} {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const cleanTitle = String(title || '').trim().toLowerCase();

  let preset = BOOK_CATALOG_PRESETS[cleanSlug];
  if (!preset) {
    if (cleanTitle.includes('sons')) preset = BOOK_CATALOG_PRESETS['these-sons-shall-rise'];
    else if (cleanTitle.includes('money') && cleanTitle.includes('ai'))
      preset = BOOK_CATALOG_PRESETS['how-to-make-money-in-an-ai-world'];
    else if (cleanTitle.includes('girl') && (cleanTitle.includes('run') || cleanTitle.includes('hurry')))
      preset = BOOK_CATALOG_PRESETS['girl-run-hurry'];
  }

  const hasValidImage =
    Boolean(imageUrl) &&
    !String(imageUrl).includes('unsplash.com') &&
    !String(imageUrl).includes('writers') &&
    !String(imageUrl).includes('these-sons-shall-rise-final.jpg');

  if (preset) {
    return {
      coverUrl: hasValidImage ? imageUrl! : preset.coverUrl,
      coverObjectPosition: preset.coverObjectPosition || 'center bottom',
      theme: preset.theme,
      slides: preset.slides,
    };
  }

  return {
    coverUrl: hasValidImage ? imageUrl! : null,
    coverObjectPosition: 'center bottom',
    theme: THEME_ROTATION[fallbackIndex % THEME_ROTATION.length],
    slides: null,
  };
}

const HOLD_DURATION_MS = 3300;
const HOLD_TICK_MS = 80;

export function useBookTypewriter(
  slides: BookTypewriterSlide[],
  isPaused: boolean,
  initialDelayMs = 0
) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [holdElapsedMs, setHoldElapsedMs] = useState(0);
  const [phase, setPhase] = useState<'waiting' | 'typing' | 'holding' | 'erasing'>(
    initialDelayMs > 0 ? 'waiting' : 'typing'
  );

  const safeSlides = slides.length > 0 ? slides : FLAGSHIP_BOOK_SLIDES;
  const activeSlide = safeSlides[slideIndex % safeSlides.length];
  const fullText = activeSlide.main;

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const id = window.setTimeout(() => {
        setTypedChars(fullText.length);
        setHoldElapsedMs(HOLD_DURATION_MS);
      }, 0);
      return () => window.clearTimeout(id);
    }

    if (isPaused && phase === 'holding') return;

    let timer: number;

    if (phase === 'waiting') {
      timer = window.setTimeout(() => setPhase('typing'), initialDelayMs);
    } else if (phase === 'typing') {
      if (typedChars < fullText.length) {
        timer = window.setTimeout(() => setTypedChars((c) => c + 1), 32);
      } else {
        timer = window.setTimeout(() => {
          setHoldElapsedMs(0);
          setPhase('holding');
        }, 0);
      }
    } else if (phase === 'holding') {
      if (safeSlides.length <= 1) return;
      if (holdElapsedMs < HOLD_DURATION_MS) {
        timer = window.setTimeout(
          () => setHoldElapsedMs((ms) => Math.min(HOLD_DURATION_MS, ms + HOLD_TICK_MS)),
          HOLD_TICK_MS
        );
      } else {
        timer = window.setTimeout(() => setPhase('erasing'), 0);
      }
    } else {
      if (typedChars > 0) {
        timer = window.setTimeout(() => setTypedChars((c) => Math.max(0, c - 2)), 14);
      } else {
        timer = window.setTimeout(() => {
          setSlideIndex((idx) => (idx + 1) % safeSlides.length);
          setHoldElapsedMs(0);
          setPhase('typing');
        }, 160);
      }
    }

    return () => window.clearTimeout(timer);
  }, [phase, typedChars, holdElapsedMs, fullText, safeSlides.length, isPaused, initialDelayMs]);

  const slideProgress =
    phase === 'waiting'
      ? 0
      : phase === 'typing'
        ? 0.35 * (typedChars / Math.max(1, fullText.length))
        : phase === 'holding'
          ? 0.35 + 0.65 * (holdElapsedMs / HOLD_DURATION_MS)
          : 1;

  const selectSlide = (nextIndex: number) => {
    if (safeSlides.length === 0) return;
    const bounded = ((nextIndex % safeSlides.length) + safeSlides.length) % safeSlides.length;
    setSlideIndex(bounded);
    setTypedChars(0);
    setHoldElapsedMs(0);
    setPhase('typing');
  };

  return {
    slideIndex: slideIndex % safeSlides.length,
    totalSlides: safeSlides.length,
    activeSlide,
    visibleMainText: fullText.slice(0, typedChars),
    slideProgress,
    selectSlide,
  };
}
