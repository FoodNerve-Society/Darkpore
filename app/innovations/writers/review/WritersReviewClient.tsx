'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArrowLeft,
  Award,
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Laptop,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Star,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  clearWriterWhatsAppOfficeHourSession,
  getWriterApplicationsAdmin,
  markWriterMeetingInvited,
  markWriterNotMovingForwardAdmin,
  markWriterWhatsAppOfficeHourSent,
  sendBulkCompletedMeetingInvites,
  sendBulkCompletedTodayCorrectionEmails,
  sendBulkIncompleteTodayCorrectionEmails,
  sendBulkOfficeHourInvites,
  sendBulkWriterDraftReminders,
  sendWriterDraftReminderEmail,
  sendWriterMeetingInviteEmail,
  sendWriterRejectionEmail,
  updateWriterApplicationReview,
  type WriterAdminStats,
  type WriterApplicationRecord,
  type WriterApplicationStatus,
  type WriterConfirmedPerks,
  type WriterReferralRecord,
} from '@/lib/actions/writers';
import {
  buildCompletedMeetingInviteCopy,
  buildCompletedTodayCorrectionEmail,
  buildCompletedTodayCorrectionWhatsApp,
  buildIncompleteTodayCorrectionEmail,
  buildOfficeHourEmail,
  buildOfficeHourWhatsApp,
  buildOverqualifiedRejectionCopy,
  buildStageWhatsAppMessage,
  classifyDraftDropOff,
  DEFAULT_MEETING_ISO,
  DEFAULT_MEETING_LINK,
  DEFAULT_MEETING_TIME_LABEL,
  getNextOfficeHourSession,
  matchesOfficeHourFilter,
  OFFICE_HOUR_MEET_LINK,
  parseWithdrawReason,
  renderMeetingInviteHtml,
  type CompletedInviteMode,
  type DraftStageInfo,
  type OfficeHourGenderFilter,
} from '@/lib/writers/draftStages';

const FONT_DISPLAY = 'var(--font-sora), var(--font-dosis), sans-serif';
const FONT_BODY = 'var(--font-lexend), var(--font-ysabeau-infant), sans-serif';
const FONT_PROSE = 'var(--font-source-serif), Georgia, serif';

const PALETTE = {
  ground: '#F8FAFC',
  ink: '#0F172A',
  inkMuted: '#475569',
  inkSubtle: '#64748B',
  forest: '#064E3B',
  emerald: '#059669',
  emeraldBright: '#10B981',
  emeraldGlass: 'rgba(16, 185, 129, 0.10)',
  emeraldBorder: 'rgba(16, 185, 129, 0.30)',
  amber: '#D97706',
  amberGlass: 'rgba(217, 119, 6, 0.11)',
  amberBorder: 'rgba(217, 119, 6, 0.32)',
  glassSurface: 'rgba(255, 255, 255, 0.84)',
  glassBorder: 'rgba(15, 23, 42, 0.10)',
  glassBorderStrong: 'rgba(15, 23, 42, 0.16)',
};

const STAGE_CHIP_STYLE: Record<
  DraftStageInfo['chipColor'],
  { bg: string; color: string; border: string }
> = {
  error: {
    bg: 'rgba(220, 38, 38, 0.09)',
    color: '#B91C1C',
    border: 'rgba(220, 38, 38, 0.32)',
  },
  warning: {
    bg: 'rgba(217, 119, 6, 0.11)',
    color: '#92400E',
    border: 'rgba(217, 119, 6, 0.35)',
  },
  info: {
    bg: 'rgba(37, 99, 235, 0.09)',
    color: '#1D4ED8',
    border: 'rgba(37, 99, 235, 0.28)',
  },
  default: {
    bg: 'rgba(100, 116, 139, 0.1)',
    color: '#334155',
    border: 'rgba(100, 116, 139, 0.28)',
  },
};

const STATUS_META: Record<
  WriterApplicationStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  draft: {
    label: 'Incomplete Draft',
    bg: 'rgba(217, 119, 6, 0.12)',
    color: '#92400E',
    border: 'rgba(217, 119, 6, 0.34)',
  },
  new: {
    label: 'New',
    bg: 'rgba(59, 130, 246, 0.10)',
    color: '#1D4ED8',
    border: 'rgba(59, 130, 246, 0.28)',
  },
  reviewing: {
    label: 'Reviewing',
    bg: 'rgba(217, 119, 6, 0.12)',
    color: '#B45309',
    border: 'rgba(217, 119, 6, 0.32)',
  },
  shortlisted: {
    label: 'Shortlisted',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#047857',
    border: 'rgba(16, 185, 129, 0.38)',
  },
  invited: {
    label: 'Invited',
    bg: 'rgba(139, 92, 246, 0.12)',
    color: '#6D28D9',
    border: 'rgba(139, 92, 246, 0.30)',
  },
  on_site: {
    label: 'On-Site',
    bg: 'rgba(6, 78, 59, 0.12)',
    color: '#064E3B',
    border: 'rgba(6, 78, 59, 0.34)',
  },
  retained: {
    label: 'Retained',
    bg: 'rgba(5, 150, 105, 0.18)',
    color: '#065F46',
    border: 'rgba(5, 150, 105, 0.45)',
  },
  rejected: {
    label: 'Rejected',
    bg: 'rgba(100, 116, 139, 0.12)',
    color: '#475569',
    border: 'rgba(100, 116, 139, 0.26)',
  },
  withdrawn: {
    label: 'Self-Withdrawn',
    bg: 'rgba(100, 116, 139, 0.11)',
    color: '#334155',
    border: 'rgba(100, 116, 139, 0.30)',
  },
};

const DURATION_LABELS: Record<string, string> = {
  '1_week': '1 Week',
  '2_weeks': '2 Weeks',
  '3_weeks': '3 Weeks',
  '4_weeks': '4 Weeks',
  '4_plus_weeks': '4+ Weeks / Staff',
};

const PERK_ITEMS: Array<{ key: keyof WriterConfirmedPerks; label: string }> = [
  { key: 'weeklyPayFriday', label: '₦25,000/week — paid weekly after review & verification' },
  { key: 'onsiteIkoroduWeekendsFree', label: 'On-site Ikorodu · 5 days/week (flexible, weekends included)' },
  { key: 'sharedFlatSolarStarlink', label: 'Rent-free shared flat · 24/7 solar · Starlink' },
  { key: 'selfCateredKitchen', label: 'Self-catered equipped kitchen (no cook provided)' },
  {
    key: 'bookSprintToRetainedAndAmbassador',
    label: 'Book sprint → retained FoodNerve writer & Ambassador path',
  },
];

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatWhatsappWaMe(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('234')) return digits;
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && (digits.startsWith('7') || digits.startsWith('8') || digits.startsWith('9'))) {
    return `234${digits}`;
  }
  return digits;
}

function formatDisplayDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function computeAgeNumber(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age > 10 && age < 90 ? age : null;
}

function computeAgeLabel(dob: string): string | null {
  const age = computeAgeNumber(dob);
  return age !== null ? `${age} yrs` : null;
}

type ReadinessBucket = 'all' | 'ready_now' | 'ready_later' | 'invited' | 'accepted' | 'rejected' | 'withdrawn';

function isApplicantOptedOut(
  app: Pick<WriterApplicationRecord, 'status' | 'emailOptOutAt'>
): boolean {
  return app.status === 'withdrawn' || Boolean(app.emailOptOutAt);
}

function isReadyNowStart(availableStartDate: string, referenceMs: number): boolean {
  if (!availableStartDate) return false;
  const parsed = Date.parse(availableStartDate);
  if (Number.isNaN(parsed)) return false;
  return parsed <= referenceMs + 7 * 24 * 60 * 60 * 1000;
}

function formatShortStartDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return 'No date';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
  });
}

function isDirectPlayableVideo(app: WriterApplicationRecord): boolean {
  if (app.videoMethod === 'r2_upload') return true;
  const cleanUrl = app.videoUrl.split('?')[0].toLowerCase();
  return /\.(mp4|mov|webm|m4v)$/.test(cleanUrl);
}

function isImageUrl(url: string): boolean {
  const cleanUrl = url.split('?')[0].toLowerCase();
  return /\.(jpg|jpeg|png|webp|gif)$/.test(cleanUrl);
}

function buildShortlistInviteLink(
  app: WriterApplicationRecord,
  meetingTime: string,
  meetingLink: string
): string {
  const waNumber = formatWhatsappWaMe(app.whatsappPhone);
  const firstName = app.fullName.trim().split(/\s+/)[0] || 'there';
  const trackLabel = app.roleTrack === 'staff_writer' ? 'Staff Writer' : 'Student Writer';
  const message = [
    `Hi ${firstName}, happy Sunday! Hope your weekend is going peacefully.`,
    ``,
    `Thank you so much for taking the time to apply for the FoodNerve × Darkpore ${trackLabel} cohort — I really enjoyed reviewing your work and you are shortlisted!`,
    ``,
    `Our live selection & onboarding meeting is ${meetingTime}. Please join us here: ${meetingLink}`,
    ``,
    `Let me know once you see this so I know to expect you — looking forward to meeting you soon.`,
    ``,
    `Warmly,`,
    `Raphael — FoodNerve`,
  ].join('\n');

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

function buildReferralPingLink(referral: WriterReferralRecord): string {
  const waNumber = formatWhatsappWaMe(referral.friendWhatsapp || '');
  const firstName = referral.friendName.trim().split(/\s+/)[0] || 'there';
  const referrerFirst = referral.referrerName.trim().split(/\s+/)[0] || 'a friend';
  const message = [
    `Hi ${firstName}, ${referrerFirst} shared your contact with the FoodNerve × Darkpore Writers Residency team.`,
    `We have rolling paid slots (₦25,000/week, rent-free Ikorodu flat with Starlink & 24/7 solar).`,
    `If you'd like to apply, visit https://foodnerve.com/writers`,
  ].join(' ');
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

const GLASS_CARD_SX = {
  bgcolor: PALETTE.glassSurface,
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  border: `1.5px solid ${PALETTE.glassBorder}`,
  borderRadius: '20px',
  boxShadow: '0 10px 32px rgba(15, 23, 42, 0.045)',
};

interface FilterState {
  roleTrack: 'all' | 'student_writer' | 'staff_writer';
  university: string;
  duration: string;
  status: string;
  ambassadorOnly: boolean;
  search: string;
}

const DEFAULT_FILTERS: FilterState = {
  roleTrack: 'all',
  university: '',
  duration: 'all',
  status: 'all',
  ambassadorOnly: false,
  search: '',
};

const REVIEWER_NAME_KEY = 'writers_reviewer_first_name';
const reviewerNameListeners = new Set<() => void>();

function subscribeReviewerName(cb: () => void) {
  reviewerNameListeners.add(cb);
  return () => {
    reviewerNameListeners.delete(cb);
  };
}

function getReviewerNameSnapshot(): string {
  try {
    const raw = window.localStorage.getItem(REVIEWER_NAME_KEY);
    if (!raw || raw.trim().toLowerCase() === 'raphael') return 'Mr Ifiok';
    if (raw.trim().toLowerCase() === 'adefolami') return 'Dr Adefolami';
    return raw;
  } catch {
    return 'Mr Ifiok';
  }
}

function getReviewerNameServerSnapshot(): string {
  return 'Mr Ifiok';
}

const BROWSER_ALERTS_KEY = 'writers_browser_alerts_enabled';
const browserAlertsListeners = new Set<() => void>();

function subscribeBrowserAlerts(cb: () => void) {
  browserAlertsListeners.add(cb);
  return () => {
    browserAlertsListeners.delete(cb);
  };
}

function getBrowserAlertsSnapshot(): boolean {
  try {
    return (
      window.localStorage.getItem(BROWSER_ALERTS_KEY) === 'true' &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    );
  } catch {
    return false;
  }
}

function getBrowserAlertsServerSnapshot(): boolean {
  return false;
}

const MEETING_LINK_KEY = 'writers_meeting_link';
const MEETING_TIME_KEY = 'writers_meeting_time';
const meetingSettingsListeners = new Set<() => void>();

function subscribeMeetingSettings(cb: () => void) {
  meetingSettingsListeners.add(cb);
  return () => {
    meetingSettingsListeners.delete(cb);
  };
}

function getMeetingLinkSnapshot(): string {
  try {
    return window.localStorage.getItem(MEETING_LINK_KEY) || DEFAULT_MEETING_LINK;
  } catch {
    return DEFAULT_MEETING_LINK;
  }
}

function getMeetingTimeSnapshot(): string {
  try {
    const saved = window.localStorage.getItem(MEETING_TIME_KEY);
    if (!saved || saved === 'Sunday, December 6 at 6:00 PM (WAT)') {
      return DEFAULT_MEETING_TIME_LABEL;
    }
    return saved;
  } catch {
    return DEFAULT_MEETING_TIME_LABEL;
  }
}

function getMeetingLinkServerSnapshot(): string {
  return DEFAULT_MEETING_LINK;
}

function getMeetingTimeServerSnapshot(): string {
  return DEFAULT_MEETING_TIME_LABEL;
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch {}
}

export default function WritersReviewClient() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));

  const [passcode, setPasscode] = useState('');
  const reviewerName = useSyncExternalStore(
    subscribeReviewerName,
    getReviewerNameSnapshot,
    getReviewerNameServerSnapshot
  );
  const browserAlertsEnabled = useSyncExternalStore(
    subscribeBrowserAlerts,
    getBrowserAlertsSnapshot,
    getBrowserAlertsServerSnapshot
  );
  const [alertsNotice, setAlertsNotice] = useState<{ type: 'info' | 'warning' | 'error'; text: string } | null>(null);
  const [showPasscode, setShowPasscode] = useState(false);

  const updateReviewerName = (val: string) => {
    try {
      window.localStorage.setItem(REVIEWER_NAME_KEY, val);
    } catch {}
    reviewerNameListeners.forEach((cb) => cb());
  };

  const setBrowserAlertsPref = (enabled: boolean) => {
    try {
      window.localStorage.setItem(BROWSER_ALERTS_KEY, enabled ? 'true' : 'false');
    } catch {}
    browserAlertsListeners.forEach((cb) => cb());
  };

  const meetingLink = useSyncExternalStore(
    subscribeMeetingSettings,
    getMeetingLinkSnapshot,
    getMeetingLinkServerSnapshot
  );
  const meetingTime = useSyncExternalStore(
    subscribeMeetingSettings,
    getMeetingTimeSnapshot,
    getMeetingTimeServerSnapshot
  );

  const updateMeetingLink = (val: string) => {
    try {
      window.localStorage.setItem(MEETING_LINK_KEY, val);
    } catch {}
    meetingSettingsListeners.forEach((cb) => cb());
  };

  const updateMeetingTime = (val: string) => {
    try {
      window.localStorage.setItem(MEETING_TIME_KEY, val);
    } catch {}
    meetingSettingsListeners.forEach((cb) => cb());
  };

  const [unlockedPasscode, setUnlockedPasscode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [applications, setApplications] = useState<WriterApplicationRecord[]>([]);
  const [referrals, setReferrals] = useState<WriterReferralRecord[]>([]);
  const [stats, setStats] = useState<WriterAdminStats | null>(null);

  const [activeTab, setActiveTab] = useState<'pipeline' | 'incomplete' | 'referrals'>('pipeline');
  const [referenceDayMs] = useState(() => Date.now());
  const [readinessBucket, setReadinessBucket] = useState<ReadinessBucket>('all');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [referralSearch, setReferralSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const seenCompletedIdsRef = useRef<Set<string> | null>(null);
  const activeTabRef = useRef(activeTab);
  const filtersRef = useRef(filters);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Per-applicant review draft state
  const [draftStatus, setDraftStatus] = useState<WriterApplicationStatus>('new');
  const [draftRating, setDraftRating] = useState<number | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [archivingNotMovingForward, setArchivingNotMovingForward] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showWithdrawnDrafts, setShowWithdrawnDrafts] = useState(false);
  const [sendingReminderId, setSendingReminderId] = useState<string | null>(null);
  const [reminderFeedback, setReminderFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [bulkReminderScope, setBulkReminderScope] = useState<'page3' | 'all_unreminded' | 'all_incomplete' | null>(null);
  const [bulkReminderFeedback, setBulkReminderFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [inviteMode, setInviteMode] = useState<CompletedInviteMode>('standard');
  const [inviteSubject, setInviteSubject] = useState('');
  const [inviteBody, setInviteBody] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [stampingInvite, setStampingInvite] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [bulkCompletedInviting, setBulkCompletedInviting] = useState(false);
  const [bulkCompletedCorrecting, setBulkCompletedCorrecting] = useState(false);
  const [bulkIncompleteCorrecting, setBulkIncompleteCorrecting] = useState(false);
  const [samplePreviewOpen, setSamplePreviewOpen] = useState(false);
  const [samplePreviewTab, setSamplePreviewTab] = useState<
    'office_hour' | 'completed_correction' | 'incomplete_correction' | 'completed_standard' | 'completed_ai'
  >('office_hour');
  const nextOfficeHourSession = useMemo(() => getNextOfficeHourSession(), []);
  const [officeHourLink, setOfficeHourLink] = useState(OFFICE_HOUR_MEET_LINK);
  const [officeHourTime, setOfficeHourTime] = useState(() => getNextOfficeHourSession().timeLabel);
  const [officeHourGender, setOfficeHourGender] = useState<OfficeHourGenderFilter>('all');
  const [officeHourLagosOnly, setOfficeHourLagosOnly] = useState(true);
  const [officeHourAdultsOnly, setOfficeHourAdultsOnly] = useState(true);
  const [officeHourIncludeSilentCompleted, setOfficeHourIncludeSilentCompleted] = useState(false);
  const [applyOfficeHourFilterToList, setApplyOfficeHourFilterToList] = useState(false);
  const [hideWaSentInList, setHideWaSentInList] = useState(false);
  const [sendingOfficeHour, setSendingOfficeHour] = useState(false);

  const waSentIds = useMemo<Set<string>>(
    () =>
      new Set(
        applications
          .filter((a) => a.waOfficeHourSession === nextOfficeHourSession.sessionKey)
          .map((a) => a.id)
      ),
    [applications, nextOfficeHourSession.sessionKey]
  );

  const buildOfficeHourWaHref = useCallback(
    (app: WriterApplicationRecord): string | null => {
      const waDigits = formatWhatsappWaMe(app.whatsappPhone);
      if (!waDigits) return null;
      const msg = buildOfficeHourWhatsApp(app, app.resumeUrl || 'https://foodnerve.com/writers', {
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
        sessionTitle: nextOfficeHourSession.title,
      });
      return `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
    },
    [officeHourLink, officeHourTime, nextOfficeHourSession.title]
  );
  const [officeHourFeedback, setOfficeHourFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [skipAiFlaggedInBulk, setSkipAiFlaggedInBulk] = useState(true);
  const [bulkCompletedFeedback, setBulkCompletedFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [proofPreviewFailed, setProofPreviewFailed] = useState<Record<string, boolean>>({});

  const syncDraftControls = useCallback(
    (app: WriterApplicationRecord | null) => {
      if (!app) return;
      setDraftStatus((app.status as WriterApplicationStatus) || 'new');
      setDraftRating(app.rating ?? null);
      setDraftNotes(app.internalNotes ?? '');
      setSaveFeedback(null);
      setReminderFeedback(null);
      setInviteFeedback(null);

      if (app.isCompleted) {
        const defaultMode: CompletedInviteMode =
          app.personalAntiAiPasted || app.boyStoryPasted ? 'ai_personal' : 'standard';
        const copy = buildCompletedMeetingInviteCopy({
          fullName: app.fullName,
          meetingLink,
          meetingTime,
          mode: defaultMode,
        });
        setInviteMode(defaultMode);
        setInviteSubject(copy.subject);
        setInviteBody(copy.bodyText);
      }
    },
    [meetingLink, meetingTime]
  );

  const fetchAdminData = useCallback(
    async (
      code: string,
      activeFilters: FilterState,
      isInitialUnlock = false,
      tab: 'pipeline' | 'incomplete' | 'referrals' = activeTab
    ) => {
      setLoading(true);
      if (isInitialUnlock) setAuthError(null);

      const res = await getWriterApplicationsAdmin(
        code,
        {
          completion: tab === 'incomplete' ? 'incomplete' : 'completed',
          roleTrack: activeFilters.roleTrack !== 'all' ? activeFilters.roleTrack : undefined,
          university: activeFilters.university.trim() || undefined,
          duration: activeFilters.duration !== 'all' ? activeFilters.duration : undefined,
          status: activeFilters.status !== 'all' ? activeFilters.status : undefined,
          ambassadorOnly: activeFilters.ambassadorOnly || undefined,
          search: activeFilters.search.trim() || undefined,
        },
        reviewerName
      );

      setLoading(false);

      if (!res.authorized) {
        setAuthError(('error' in res ? res.error : undefined) || 'Invalid passcode.');
        if (isInitialUnlock) setUnlockedPasscode(null);
        return false;
      }

      if (tab !== 'incomplete' && seenCompletedIdsRef.current === null) {
        seenCompletedIdsRef.current = new Set(res.applications.map((a) => a.id));
      }

      setUnlockedPasscode(code);
      setApplications(res.applications);
      setReferrals(res.referrals);
      setStats(res.stats);

      const currentId = selectedIdRef.current;
      const nextApp =
        res.applications.find((a) => a.id === currentId) ?? res.applications[0] ?? null;
      const nextId = nextApp?.id ?? null;
      selectedIdRef.current = nextId;
      setSelectedId(nextId);
      syncDraftControls(nextApp);
      return true;
    },
    [reviewerName, activeTab, syncDraftControls]
  );

  const markWaSent = useCallback(
    (id: string) => {
      const sessionKey = nextOfficeHourSession.sessionKey;
      const nowIso = new Date().toISOString();
      let prevSession: string | null = null;
      let prevSentAt: string | null = null;

      setApplications((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          prevSession = a.waOfficeHourSession ?? null;
          prevSentAt = a.waOfficeHourSentAt ?? null;
          return {
            ...a,
            waOfficeHourSession: sessionKey,
            waOfficeHourSentAt: nowIso,
          };
        })
      );

      if (!unlockedPasscode) return;
      void markWriterWhatsAppOfficeHourSent(unlockedPasscode, id, sessionKey).then((res) => {
        if (!res.success) {
          setApplications((prev) =>
            prev.map((a) =>
              a.id === id
                ? {
                    ...a,
                    waOfficeHourSession: prevSession,
                    waOfficeHourSentAt: prevSentAt,
                  }
                : a
            )
          );
          setOfficeHourFeedback({
            type: 'error',
            text: res.error || 'Failed to save WhatsApp sent status.',
          });
        }
      });
    },
    [unlockedPasscode, nextOfficeHourSession.sessionKey]
  );

  const clearWaSent = useCallback(() => {
    const sessionKey = nextOfficeHourSession.sessionKey;
    setApplications((prev) =>
      prev.map((a) =>
        a.waOfficeHourSession === sessionKey ? { ...a, waOfficeHourSession: null } : a
      )
    );

    if (!unlockedPasscode) return;
    void clearWriterWhatsAppOfficeHourSession(unlockedPasscode, sessionKey).then((res) => {
      if (!res.success) {
        setOfficeHourFeedback({
          type: 'error',
          text: res.error || 'Failed to reset WhatsApp sent checkmarks.',
        });
        fetchAdminData(unlockedPasscode, filtersRef.current, false, activeTabRef.current);
      }
    });
  }, [unlockedPasscode, nextOfficeHourSession.sessionKey, fetchAdminData]);

  // Sync unlocked server filters smoothly when filter controls or active tab change
  useEffect(() => {
    if (!unlockedPasscode) return;
    const timer = window.setTimeout(() => {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [unlockedPasscode, filters, activeTab, fetchAdminData]);

  // Live background browser notification check every 2m while Review Desk is open with Alerts On
  useEffect(() => {
    if (!unlockedPasscode || !browserAlertsEnabled) return;

    let lastCheckAt = 0;
    let checkInFlight = false;

    const checkNewApplications = async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (checkInFlight) return;
      checkInFlight = true;
      lastCheckAt = Date.now();

      try {
        const res = await getWriterApplicationsAdmin(
          unlockedPasscode,
          { completion: 'completed' },
          reviewerName
        );
        if (!res.authorized) return;

        if (seenCompletedIdsRef.current === null) {
          seenCompletedIdsRef.current = new Set(res.applications.map((a) => a.id));
          return;
        }

        const newlyArrived = res.applications.filter(
          (a) => !seenCompletedIdsRef.current?.has(a.id)
        );

        if (newlyArrived.length > 0) {
          newlyArrived.forEach((a) => seenCompletedIdsRef.current?.add(a.id));
          playNotificationChime();

          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            newlyArrived.slice(0, 3).forEach((app) => {
              const notif = new Notification('New FoodNerve Writer Application', {
                body: `${app.fullName || 'Applicant'} (${app.university || 'Batch 3'}) just submitted.`,
                tag: app.id,
              });
              notif.onclick = () => {
                window.focus();
                setActiveTab('pipeline');
                selectedIdRef.current = app.id;
                setSelectedId(app.id);
                syncDraftControls(app);
                notif.close();
              };
            });
          }

          fetchAdminData(unlockedPasscode, filtersRef.current, false, activeTabRef.current);
        }
      } finally {
        checkInFlight = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void checkNewApplications();
    }, 120000);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastCheckAt < 10000) return;
      void checkNewApplications();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      window.clearInterval(intervalId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [unlockedPasscode, browserAlertsEnabled, reviewerName, fetchAdminData, syncDraftControls]);

  const handleToggleBrowserAlerts = async () => {
    setAlertsNotice(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setAlertsNotice({
        type: 'warning',
        text: 'This browser does not support desktop notifications. Submission emails will still arrive at inyangraphael@gmail.com.',
      });
      return;
    }

    if (browserAlertsEnabled) {
      setBrowserAlertsPref(false);
      return;
    }

    if (Notification.permission === 'denied') {
      setAlertsNotice({
        type: 'warning',
        text: 'Browser notifications are currently blocked for this site. Enable Notifications in your browser site settings (lock icon next to URL) and click again.',
      });
      return;
    }

    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();

    if (permission === 'granted') {
      setBrowserAlertsPref(true);
      playNotificationChime();
      new Notification('FoodNerve Browser Alerts Active', {
        body: 'You will get a live desktop notification whenever a candidate submits.',
      });
    } else {
      setAlertsNotice({
        type: 'info',
        text: 'Notification permission was not granted. You can allow it anytime in your browser settings.',
      });
    }
  };

  const selectedApplicant = useMemo(
    () => applications.find((a) => a.id === selectedId) ?? null,
    [applications, selectedId]
  );

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setAuthError('Enter your review passcode.');
      return;
    }
    await fetchAdminData(passcode.trim(), filters, true);
  };

  const handleSelectApplicant = (id: string) => {
    selectedIdRef.current = id;
    setSelectedId(id);
    const chosen = applications.find((a) => a.id === id) ?? null;
    syncDraftControls(chosen);
    if (!isDesktop) {
      setMobileDrawerOpen(true);
    }
  };

  const handleSaveReview = async () => {
    if (!unlockedPasscode || !selectedApplicant) return;
    setSavingReview(true);
    setSaveFeedback(null);

    const res = await updateWriterApplicationReview(unlockedPasscode, selectedApplicant.id, {
      status: draftStatus,
      rating: draftRating,
      internalNotes: draftNotes,
    });

    setSavingReview(false);

    if (!res.success) {
      setSaveFeedback({ type: 'error', text: res.error || 'Failed to save review.' });
      return;
    }

    setApplications((prev) =>
      prev.map((app) =>
        app.id === selectedApplicant.id
          ? {
              ...app,
              status: draftStatus,
              rating: draftRating,
              internalNotes: draftNotes,
              updatedAt: new Date().toISOString(),
            }
          : app
      )
    );
    setSaveFeedback({ type: 'success', text: 'Review saved.' });
    // Refresh KPI counts silently
    fetchAdminData(unlockedPasscode, filters, false);
  };

  const handleMarkNotMovingForward = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setArchivingNotMovingForward(true);
    setSaveFeedback(null);

    const res = await markWriterNotMovingForwardAdmin(unlockedPasscode, app.id);
    setArchivingNotMovingForward(false);

    if (!res.success) {
      setSaveFeedback({
        type: 'error',
        text: res.error || 'Failed to mark application as not moving forward.',
      });
      return;
    }

    const nextOptOutAt = res.emailOptOutAt || new Date().toISOString();
    const nextReason = res.withdrawReason || 'closed_by_reviewer';
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              status: 'withdrawn',
              emailOptOutAt: nextOptOutAt,
              withdrawReason: nextReason,
              futureBatchOk: false,
              updatedAt: nextOptOutAt,
            }
          : item
      )
    );
    setDraftStatus('withdrawn');
    setSaveFeedback({
      type: 'success',
      text: 'Closed silently (no email sent) — messaging locked.',
    });
  };

  const handleSendDraftReminder = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setSendingReminderId(app.id);
    setReminderFeedback(null);

    const res = await sendWriterDraftReminderEmail(unlockedPasscode, app.id);
    setSendingReminderId(null);

    if (!res.success) {
      setReminderFeedback({
        type: 'error',
        text: res.error || 'Failed to send reminder email.',
      });
      return;
    }

    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              reminderSentAt: res.reminderSentAt || new Date().toISOString(),
              reminderCount: res.reminderCount ?? item.reminderCount + 1,
            }
          : item
      )
    );
    setReminderFeedback({
      type: 'success',
      text: `Completion reminder sent to ${app.email}.`,
    });
  };

  const draftStageSummary = useMemo(() => {
    const counts = {
      video_stuck: 0,
      proof_stuck: 0,
      page3_writing: 0,
      page2_prompt: 0,
      page1_profile: 0,
      page3Total: 0,
      unremindedWithEmail: 0,
      allIncompleteWithEmail: 0,
    };
    if (activeTab !== 'incomplete') return counts;
    for (const app of applications) {
      if (isApplicantOptedOut(app)) continue;
      const info = classifyDraftDropOff(app);
      counts[info.stage] += 1;
      if (app.email) counts.allIncompleteWithEmail += 1;
      if (info.isPage3 && app.email) counts.page3Total += 1;
      if (!app.reminderSentAt && app.reminderCount === 0 && app.email) {
        counts.unremindedWithEmail += 1;
      }
    }
    return counts;
  }, [applications, activeTab]);

  const completedInviteSummary = useMemo(() => {
    const summary = {
      completedTotal: 0,
      invitedStamped: 0,
      pendingClean: 0,
      pendingAiFlagged: 0,
      pendingAny: 0,
    };
    if (activeTab !== 'pipeline') return summary;
    for (const app of applications) {
      if (!app.isCompleted) continue;
      summary.completedTotal += 1;
      if (app.meetingInviteSentAt || app.status === 'invited') {
        summary.invitedStamped += 1;
      } else if (app.status !== 'rejected' && !isApplicantOptedOut(app) && app.email) {
        summary.pendingAny += 1;
        if (app.personalAntiAiPasted || app.boyStoryPasted) {
          summary.pendingAiFlagged += 1;
        } else {
          summary.pendingClean += 1;
        }
      }
    }
    return summary;
  }, [applications, activeTab]);

  const completedBucketCounts = useMemo(() => {
    const counts = {
      all: 0,
      ready_now: 0,
      ready_later: 0,
      invited: 0,
      accepted: 0,
      rejected: 0,
      withdrawn: 0,
    };
    if (activeTab !== 'pipeline') return counts;
    for (const app of applications) {
      if (!app.isCompleted) continue;
      counts.all += 1;
      if (isApplicantOptedOut(app)) {
        counts.withdrawn += 1;
      } else if (app.status === 'rejected') {
        counts.rejected += 1;
      } else if (isReadyNowStart(app.availableStartDate, referenceDayMs)) {
        counts.ready_now += 1;
      } else {
        counts.ready_later += 1;
      }
      if (app.status === 'invited' || Boolean(app.meetingInviteSentAt)) {
        counts.invited += 1;
      }
      if (app.status === 'on_site' || app.status === 'retained') {
        counts.accepted += 1;
      }
    }
    return counts;
  }, [applications, activeTab, referenceDayMs]);

  const withdrawnDraftCount = useMemo(
    () => applications.filter((a) => !a.isCompleted && isApplicantOptedOut(a)).length,
    [applications]
  );

  const withdrawnDropOffSummary = useMemo(() => {
    if (activeTab !== 'incomplete' || !showWithdrawnDrafts || withdrawnDraftCount === 0) return '';
    const counts = new Map<string, number>();
    for (const a of applications) {
      if (a.isCompleted || !isApplicantOptedOut(a)) continue;
      const label = parseWithdrawReason(a.withdrawReason).shortLabel;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    if (counts.size === 0) return '';
    const parts = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => `${label}: ${count}`);
    return `Drop-off reasons: ${parts.join(' · ')}`;
  }, [applications, activeTab, showWithdrawnDrafts, withdrawnDraftCount]);

  const displayedApplications = useMemo(() => {
    let base = applications;
    if (activeTab === 'incomplete' && !showWithdrawnDrafts) {
      base = base.filter((a) => !isApplicantOptedOut(a));
    }
    if (activeTab === 'pipeline' && readinessBucket !== 'all') {
      const sortByStartAsc = (list: WriterApplicationRecord[]) =>
        [...list].sort((a, b) => (a.availableStartDate || '9999').localeCompare(b.availableStartDate || '9999'));

      switch (readinessBucket) {
        case 'ready_now':
          base = sortByStartAsc(
            applications.filter(
              (a) =>
                a.status !== 'rejected' &&
                !isApplicantOptedOut(a) &&
                isReadyNowStart(a.availableStartDate, referenceDayMs)
            )
          );
          break;
        case 'ready_later':
          base = sortByStartAsc(
            applications.filter(
              (a) =>
                a.status !== 'rejected' &&
                !isApplicantOptedOut(a) &&
                !isReadyNowStart(a.availableStartDate, referenceDayMs)
            )
          );
          break;
        case 'invited':
          base = applications.filter((a) => a.status === 'invited' || Boolean(a.meetingInviteSentAt));
          break;
        case 'accepted':
          base = applications.filter((a) => a.status === 'on_site' || a.status === 'retained');
          break;
        case 'rejected':
          base = applications.filter((a) => a.status === 'rejected');
          break;
        case 'withdrawn':
          base = applications.filter((a) => isApplicantOptedOut(a));
          break;
      }
    }

    if (applyOfficeHourFilterToList) {
      const opts = {
        includeDrafts: true,
        includeSilentCompleted: activeTab === 'pipeline' ? true : officeHourIncludeSilentCompleted,
        genderFilter: officeHourGender,
        lagosOgunOnly: officeHourLagosOnly,
        adults18to26Only: officeHourAdultsOnly,
      };
      base = base.filter((a) => matchesOfficeHourFilter(a, opts));
    }

    if (hideWaSentInList) {
      base = base.filter((a) => !waSentIds.has(a.id));
    }

    return base;
  }, [
    applications,
    activeTab,
    showWithdrawnDrafts,
    readinessBucket,
    referenceDayMs,
    applyOfficeHourFilterToList,
    hideWaSentInList,
    waSentIds,
    officeHourGender,
    officeHourLagosOnly,
    officeHourAdultsOnly,
    officeHourIncludeSilentCompleted,
  ]);

  const officeHourMatchingCount = useMemo(() => {
    const seen = new Set<string>();
    const opts = {
      includeDrafts: true,
      includeSilentCompleted: officeHourIncludeSilentCompleted,
      genderFilter: officeHourGender,
      lagosOgunOnly: officeHourLagosOnly,
      adults18to26Only: officeHourAdultsOnly,
    };
    let count = 0;
    for (const app of applications) {
      const email = (app.email || '').trim().toLowerCase();
      if (!email || seen.has(email)) continue;
      if (matchesOfficeHourFilter(app, opts)) {
        seen.add(email);
        count += 1;
      }
    }
    return count;
  }, [
    applications,
    officeHourIncludeSilentCompleted,
    officeHourGender,
    officeHourLagosOnly,
    officeHourAdultsOnly,
  ]);

  const handleSwitchInviteMode = (app: WriterApplicationRecord, mode: CompletedInviteMode) => {
    setInviteMode(mode);
    setInviteFeedback(null);
    const copy =
      mode === 'reject_overqualified'
        ? buildOverqualifiedRejectionCopy({ fullName: app.fullName })
        : buildCompletedMeetingInviteCopy({
            fullName: app.fullName,
            meetingLink,
            meetingTime,
            mode,
          });
    setInviteSubject(copy.subject);
    setInviteBody(copy.bodyText);
  };

  const handleSendCustomMeetingInvite = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setSendingInvite(true);
    setInviteFeedback(null);

    if (inviteMode === 'reject_overqualified') {
      const rejRes = await sendWriterRejectionEmail(unlockedPasscode, app.id, {
        subject: inviteSubject,
        bodyText: inviteBody,
      });

      setSendingInvite(false);

      if (!rejRes.success) {
        setInviteFeedback({
          type: 'error',
          text: rejRes.error || 'Failed to send rejection email.',
        });
        return;
      }

      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status: 'rejected' } : item))
      );
      setDraftStatus('rejected');
      setInviteFeedback({
        type: 'success',
        text: `Overqualified rejection email sent to ${app.email} — status updated to Rejected.`,
      });
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
      return;
    }

    const res = await sendWriterMeetingInviteEmail(unlockedPasscode, app.id, {
      subject: inviteSubject,
      bodyText: inviteBody,
      meetingLink,
      meetingTime,
    });

    setSendingInvite(false);

    if (!res.success) {
      setInviteFeedback({
        type: 'error',
        text: res.error || 'Failed to send meeting invite email.',
      });
      return;
    }

    const stampedAt = res.meetingInviteSentAt || new Date().toISOString();
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              meetingInviteSentAt: stampedAt,
              status: 'invited',
            }
          : item
      )
    );
    setDraftStatus('invited');
    setInviteFeedback({
      type: 'success',
      text: `Custom meeting invite sent to ${app.email} — stamped & status moved to Invited.`,
    });
    fetchAdminData(unlockedPasscode, filters, false, activeTab);
  };

  const handleStampMeetingInvited = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setStampingInvite(true);
    setInviteFeedback(null);

    const res = await markWriterMeetingInvited(unlockedPasscode, app.id);
    setStampingInvite(false);

    if (!res.success) {
      setInviteFeedback({
        type: 'error',
        text: res.error || 'Failed to stamp invite.',
      });
      return;
    }

    const stampedAt = res.meetingInviteSentAt || new Date().toISOString();
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              meetingInviteSentAt: stampedAt,
              status: 'invited',
            }
          : item
      )
    );
    setDraftStatus('invited');
    setInviteFeedback({
      type: 'success',
      text: 'Invite timestamp recorded & status updated to Invited.',
    });
    fetchAdminData(unlockedPasscode, filters, false, activeTab);
  };

  const handleBulkCompletedInvites = async () => {
    if (!unlockedPasscode) return;
    setBulkCompletedInviting(true);
    setBulkCompletedFeedback(null);

    const res = await sendBulkCompletedMeetingInvites(unlockedPasscode, {
      meetingLink,
      meetingTime,
      skipAiFlagged: skipAiFlaggedInBulk,
    });

    setBulkCompletedInviting(false);

    if (!res.success && res.error) {
      setBulkCompletedFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} meeting invite${res.sentCount === 1 ? '' : 's'} and stamped Invited (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setBulkCompletedFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }
  };

  const handleSendCompletedTodayCorrection = async () => {
    if (!unlockedPasscode) return;
    setBulkCompletedCorrecting(true);
    setBulkCompletedFeedback(null);

    const res = await sendBulkCompletedTodayCorrectionEmails(unlockedPasscode, {
      meetingLink,
      meetingTime,
      targetIso: DEFAULT_MEETING_ISO,
    });

    setBulkCompletedCorrecting(false);

    if (!res.success && res.error) {
      setBulkCompletedFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} Today 6 PM correction + countdown email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setBulkCompletedFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }
  };

  const handleSendIncompleteTodayCorrection = async () => {
    if (!unlockedPasscode) return;
    setBulkIncompleteCorrecting(true);
    setBulkReminderFeedback(null);

    const res = await sendBulkIncompleteTodayCorrectionEmails(unlockedPasscode, {
      meetingTime,
      targetIso: DEFAULT_MEETING_ISO,
    });

    setBulkIncompleteCorrecting(false);

    if (!res.success && res.error) {
      setBulkReminderFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} "Before 6 PM Today" correction + countdown email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setBulkReminderFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }
  };

  const handleSendOfficeHourInvites = async () => {
    if (!unlockedPasscode) return;
    setSendingOfficeHour(true);
    setOfficeHourFeedback(null);

    const res = await sendBulkOfficeHourInvites(unlockedPasscode, {
      includeDrafts: true,
      includeSilentCompleted: officeHourIncludeSilentCompleted,
      genderFilter: officeHourGender,
      lagosOgunOnly: officeHourLagosOnly,
      adults18to26Only: officeHourAdultsOnly,
      meetingLink: officeHourLink,
      meetingTime: officeHourTime,
      targetIso: nextOfficeHourSession.startIso,
    });

    setSendingOfficeHour(false);

    if (!res.success && res.error) {
      setOfficeHourFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} Office Hour email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setOfficeHourFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }
  };

  const samplePreviewContent = useMemo(() => {
    const sampleName = selectedApplicant?.fullName || 'Adaeze Okafor';
    const sampleResumeUrl =
      selectedApplicant && !selectedApplicant.isCompleted && selectedApplicant.resumeUrl
        ? selectedApplicant.resumeUrl
        : 'https://foodnerve.com/writers?resume=sample&token=demo';
    const sampleDraftInput =
      selectedApplicant && !selectedApplicant.isCompleted
        ? selectedApplicant
        : {
            fullName: sampleName,
            currentPage: 3,
            boyStoryText: 'Sample story response saved on Page 3.',
            videoUrl: '',
            schoolAgeProofUrl: '',
          };

    let subject = '';
    let html = '';
    let whatsapp = '';

    if (samplePreviewTab === 'office_hour') {
      const email = buildOfficeHourEmail(selectedApplicant || sampleDraftInput, sampleResumeUrl, {
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
        targetIso: nextOfficeHourSession.startIso,
        endIso: nextOfficeHourSession.endIso,
        sessionTitle: nextOfficeHourSession.title,
        recipientKey: 'preview',
      });
      subject = email.subject;
      html = email.html;
      whatsapp = buildOfficeHourWhatsApp(selectedApplicant || sampleDraftInput, sampleResumeUrl, {
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
        sessionTitle: nextOfficeHourSession.title,
      });
    } else if (samplePreviewTab === 'completed_correction') {
      const email = buildCompletedTodayCorrectionEmail({
        fullName: sampleName,
        meetingLink,
        meetingTime,
        targetIso: DEFAULT_MEETING_ISO,
        recipientKey: 'preview',
      });
      subject = email.subject;
      html = email.html;
      whatsapp = buildCompletedTodayCorrectionWhatsApp({
        fullName: sampleName,
        meetingLink,
        meetingTime,
      });
    } else if (samplePreviewTab === 'incomplete_correction') {
      const email = buildIncompleteTodayCorrectionEmail(sampleDraftInput, sampleResumeUrl, {
        meetingTime,
        targetIso: DEFAULT_MEETING_ISO,
        recipientKey: 'preview',
      });
      subject = email.subject;
      html = email.html;
      whatsapp = buildStageWhatsAppMessage(sampleDraftInput, sampleResumeUrl, { meetingTime });
    } else if (samplePreviewTab === 'completed_standard') {
      const copy = buildCompletedMeetingInviteCopy({
        fullName: sampleName,
        meetingLink,
        meetingTime,
        mode: 'standard',
      });
      subject = copy.subject;
      html = renderMeetingInviteHtml({
        subject: copy.subject,
        bodyText: copy.bodyText,
        meetingLink,
        meetingTime,
      });
      whatsapp = copy.bodyText;
    } else {
      const copy = buildCompletedMeetingInviteCopy({
        fullName: sampleName,
        meetingLink,
        meetingTime,
        mode: 'ai_personal',
      });
      subject = copy.subject;
      html = renderMeetingInviteHtml({
        subject: copy.subject,
        bodyText: copy.bodyText,
        meetingLink,
        meetingTime,
      });
      whatsapp = copy.bodyText;
    }

    return {
      subject,
      html: html.replaceAll('https://foodnerve.com/api/writers/countdown', '/api/writers/countdown'),
      whatsapp,
    };
  }, [samplePreviewTab, selectedApplicant, meetingLink, meetingTime, officeHourLink, officeHourTime, nextOfficeHourSession]);

  const handleSendBulkReminders = async (scope: 'page3' | 'all_unreminded' | 'all_incomplete') => {
    if (!unlockedPasscode) return;
    setBulkReminderScope(scope);
    setBulkReminderFeedback(null);

    const res = await sendBulkWriterDraftReminders(unlockedPasscode, scope, { meetingTime });
    setBulkReminderScope(null);

    if (!res.success && res.error) {
      setBulkReminderFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} stage-tailored email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setBulkReminderFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      fetchAdminData(unlockedPasscode, filters, false, activeTab);
    }
  };

  const filteredReferrals = useMemo(() => {
    const q = referralSearch.trim().toLowerCase();
    if (!q) return referrals;
    return referrals.filter((r) =>
      [r.friendName, r.friendEmail || '', r.friendWhatsapp || '', r.referrerName, r.referrerEmail || '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [referrals, referralSearch]);

  const universityBreakdown = useMemo(() => {
    const base = stats?.byUniversity ?? {};
    const orderedKeys = ['UNILAG', 'LASU', 'LASUSTECH'];
    const entries: Array<[string, number]> = orderedKeys.map((u) => [u, base[u] ?? 0]);
    for (const [k, v] of Object.entries(base)) {
      if (!orderedKeys.includes(k)) entries.push([k, v]);
    }
    return entries;
  }, [stats]);

  const exportCsv = () => {
    const headers = [
      'Full Name',
      'Completed',
      'Current Page',
      'Track',
      'Status',
      'Rating',
      'University',
      'Level',
      'Course',
      'CGPA',
      'Ambassador',
      'Start Date',
      'Duration',
      'Email',
      'WhatsApp',
      'Collab Score',
      'Laptop',
      'Writing Experience',
      'Flatmate OK',
      'Anti-AI Pasted',
      'Boy Story Pasted',
      'Reminders Sent',
      'Meeting Invite Sent',
      'Timestamp',
    ];
    const escapeCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = applications.map((a) =>
      [
        a.fullName || 'Unnamed Draft',
        a.isCompleted ? 'Yes' : 'No',
        a.currentPage,
        a.roleTrack || '',
        a.status,
        a.rating ?? '',
        a.university || '',
        a.academicLevel || '',
        a.fieldOfStudy || '',
        a.lastCgpa ?? '',
        a.interestedAmbassador ? 'Yes' : 'No',
        a.availableStartDate || '',
        a.plannedDuration || '',
        a.email || '',
        a.whatsappPhone || '',
        a.collaborationScore ?? '',
        a.hasLaptop === null ? '' : a.hasLaptop ? 'Yes' : 'No',
        a.writingExperience || '',
        a.flatmateOk === null ? '' : a.flatmateOk ? 'Yes' : 'No',
        a.personalAntiAiPasted ? 'Pasted' : 'Typed',
        a.boyStoryPasted ? 'Pasted' : 'Typed',
        a.reminderCount ?? 0,
        a.meetingInviteSentAt || '',
        a.submittedAt || a.updatedAt,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodnerve-writers-applicants-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const renderOptedOutBadges = (app: WriterApplicationRecord, compact = false) => {
    const reason = parseWithdrawReason(app.withdrawReason);
    const chipHeight = compact ? 22 : 24;
    const chipFont = compact ? '0.68rem' : '0.73rem';
    return (
      <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip
          label="Opted Out — Messages Stopped"
          size="small"
          sx={{
            height: chipHeight,
            fontFamily: FONT_BODY,
            fontWeight: 700,
            fontSize: chipFont,
            bgcolor: 'rgba(100, 116, 139, 0.11)',
            color: '#334155',
            border: '1.5px solid rgba(100, 116, 139, 0.30)',
          }}
        />
        <Chip
          label={reason.shortLabel}
          size="small"
          sx={{
            height: chipHeight,
            fontFamily: FONT_BODY,
            fontWeight: 700,
            fontSize: chipFont,
            bgcolor: 'rgba(15, 23, 42, 0.05)',
            color: PALETTE.inkMuted,
            border: `1px solid ${PALETTE.glassBorder}`,
          }}
        />
        {app.futureBatchOk && (
          <Chip
            label="Open Next Batch"
            size="small"
            sx={{
              height: chipHeight,
              fontFamily: FONT_BODY,
              fontWeight: 700,
              fontSize: chipFont,
              bgcolor: 'rgba(37, 99, 235, 0.09)',
              color: '#1D4ED8',
              border: '1.5px solid rgba(37, 99, 235, 0.28)',
            }}
          />
        )}
      </Stack>
    );
  };

  const renderApplicantDetail = (app: WriterApplicationRecord) => {
    const statusMeta = STATUS_META[app.status as WriterApplicationStatus] || STATUS_META.new;
    const optedOut = isApplicantOptedOut(app);
    const parsedWithdraw = optedOut ? parseWithdrawReason(app.withdrawReason) : null;
    const draftStage = !app.isCompleted ? classifyDraftDropOff(app) : null;
    const antiAiWords = countWords(app.personalAntiAiText);
    const boyStoryWords = countWords(app.boyStoryText);
    const founderSearchWords = countWords(app.aiFounderSearchText);
    const ageLabel = computeAgeLabel(app.dateOfBirth);
    const waDigits = formatWhatsappWaMe(app.whatsappPhone);
    const playableVideo = isDirectPlayableVideo(app);
    const proofIsImage = isImageUrl(app.schoolAgeProofUrl) && !proofPreviewFailed[app.id];

    return (
      <Stack spacing={2.5} sx={{ fontFamily: FONT_BODY }}>
        {/* Applicant Identity Header */}
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            borderRadius: '18px',
            bgcolor: 'rgba(6, 78, 59, 0.04)',
            border: `1.5px solid ${PALETTE.emeraldBorder}`,
          }}
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 1.5 }}
          >
            <Box>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', mb: 0.6 }}>
                <Chip
                  label={
                    app.roleTrack === 'staff_writer'
                      ? 'Staff Writer'
                      : app.roleTrack === 'student_writer'
                        ? 'Student Writer'
                        : 'Track not chosen'
                  }
                  size="small"
                  sx={{
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    bgcolor: app.roleTrack === 'staff_writer' ? 'rgba(15, 23, 42, 0.08)' : PALETTE.emeraldGlass,
                    color: app.roleTrack === 'staff_writer' ? PALETTE.ink : PALETTE.forest,
                    border: `1.5px solid ${app.roleTrack === 'staff_writer' ? PALETTE.glassBorderStrong : PALETTE.emeraldBorder}`,
                  }}
                />
                <Chip
                  label={statusMeta.label}
                  size="small"
                  sx={{
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    bgcolor: statusMeta.bg,
                    color: statusMeta.color,
                    border: `1.5px solid ${statusMeta.border}`,
                  }}
                />
                {!app.isCompleted && (
                  <Chip
                    icon={<Clock size={12} />}
                    label={`Page ${app.currentPage} / 4`}
                    size="small"
                    sx={{
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: 'rgba(15, 23, 42, 0.06)',
                      color: PALETTE.ink,
                      border: `1.5px solid ${PALETTE.glassBorderStrong}`,
                    }}
                  />
                )}
                {draftStage && (
                  <Chip
                    label={draftStage.label}
                    size="small"
                    sx={{
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: STAGE_CHIP_STYLE[draftStage.chipColor].bg,
                      color: STAGE_CHIP_STYLE[draftStage.chipColor].color,
                      border: `1.5px solid ${STAGE_CHIP_STYLE[draftStage.chipColor].border}`,
                    }}
                  />
                )}
                {app.interestedAmbassador && (
                  <Chip
                    icon={<Award size={13} />}
                    label="Ambassador Opt-In"
                    size="small"
                    sx={{
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: PALETTE.amberGlass,
                      color: '#92400E',
                      border: `1.5px solid ${PALETTE.amberBorder}`,
                    }}
                  />
                )}
                {app.meetingInviteSentAt && (
                  <Chip
                    icon={<CheckCircle2 size={13} />}
                    label={`Invite Sent · ${formatDateTime(app.meetingInviteSentAt)}`}
                    size="small"
                    sx={{
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: PALETTE.emeraldGlass,
                      color: PALETTE.forest,
                      border: `1.5px solid ${PALETTE.emeraldBorder}`,
                    }}
                  />
                )}
              </Stack>

              <Typography
                sx={{
                  fontFamily: FONT_DISPLAY,
                  fontWeight: 800,
                  fontSize: { xs: '1.3rem', sm: '1.5rem' },
                  color: PALETTE.ink,
                  letterSpacing: '-0.02em',
                }}
              >
                {app.fullName || 'Unnamed Draft'}
              </Typography>
              <Typography sx={{ fontSize: '0.86rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                {app.university || 'University —'} · {app.academicLevel || 'Level —'} · {app.fieldOfStudy || 'Course —'}
                {app.lastCgpa ? ` · CGPA: ${app.lastCgpa}` : ''}
              </Typography>
              {draftStage && (
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: STAGE_CHIP_STYLE[draftStage.chipColor].color, mt: 0.4 }}>
                  Drop-off stage: {draftStage.shortReason}
                </Typography>
              )}
            </Box>

            {optedOut ? (
              renderOptedOutBadges(app, false)
            ) : app.isCompleted ? (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                  component="a"
                  href={buildShortlistInviteLink(app, meetingTime, meetingLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  startIcon={<MessageCircle size={16} />}
                  sx={{
                    bgcolor: PALETTE.emerald,
                    color: '#FFFFFF',
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                    borderRadius: '12px',
                    px: 2,
                    py: 1,
                    boxShadow: '0 6px 18px rgba(5, 150, 105, 0.22)',
                    '&:hover': { bgcolor: PALETTE.forest },
                  }}
                >
                  WhatsApp Invite
                </Button>
                {(() => {
                  const detailWaHref = buildOfficeHourWaHref(app);
                  const detailWaSent = waSentIds.has(app.id);
                  if (!detailWaHref) return null;
                  return (
                    <Button
                      component="a"
                      href={detailWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant={detailWaSent ? 'contained' : 'outlined'}
                      startIcon={detailWaSent ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                      onClick={() => markWaSent(app.id)}
                      sx={{
                        ...(detailWaSent
                          ? {
                              bgcolor: PALETTE.emeraldGlass,
                              color: PALETTE.forest,
                              border: `1.5px solid ${PALETTE.emeraldBorder}`,
                              boxShadow: 'none',
                              '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.18)' },
                            }
                          : {
                              borderColor: PALETTE.emeraldBorder,
                              borderWidth: '1.5px',
                              color: PALETTE.forest,
                            }),
                        fontFamily: FONT_BODY,
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        textTransform: 'none',
                        borderRadius: '12px',
                      }}
                    >
                      {detailWaSent ? 'WA Sent ✓' : 'WhatsApp 7 PM Call'}
                    </Button>
                  );
                })()}
              </Stack>
            ) : (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  variant="contained"
                  disabled={!app.email || sendingReminderId === app.id}
                  startIcon={sendingReminderId === app.id ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                  onClick={() => handleSendDraftReminder(app)}
                  sx={{
                    bgcolor: PALETTE.amber,
                    color: '#FFFFFF',
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                    borderRadius: '12px',
                    px: 2,
                    py: 1,
                    boxShadow: '0 6px 18px rgba(217, 119, 6, 0.22)',
                    '&:hover': { bgcolor: '#B45309' },
                  }}
                >
                  {sendingReminderId === app.id
                    ? 'Sending…'
                    : app.reminderCount > 0
                      ? `Resend Reminder (${app.reminderCount})`
                      : 'Send Reminder'}
                </Button>
                {(() => {
                  const detailWaHref = buildOfficeHourWaHref(app);
                  const detailWaSent = waSentIds.has(app.id);
                  if (!detailWaHref) return null;
                  return (
                    <>
                      <Button
                        component="a"
                        href={detailWaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant={detailWaSent ? 'outlined' : 'contained'}
                        startIcon={detailWaSent ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                        onClick={() => markWaSent(app.id)}
                        sx={{
                          ...(detailWaSent
                            ? {
                                bgcolor: PALETTE.emeraldGlass,
                                borderColor: PALETTE.emeraldBorder,
                                borderWidth: '1.5px',
                                color: PALETTE.forest,
                                '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.18)' },
                              }
                            : {
                                bgcolor: PALETTE.forest,
                                color: '#FFFFFF',
                                '&:hover': { bgcolor: PALETTE.emerald },
                              }),
                          fontFamily: FONT_BODY,
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textTransform: 'none',
                          borderRadius: '12px',
                        }}
                      >
                        {detailWaSent ? 'WA Sent ✓' : 'WhatsApp Call + Continue Link'}
                      </Button>
                      <Button
                        component="a"
                        href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                          buildStageWhatsAppMessage(app, app.resumeUrl || 'https://foodnerve.com/writers', { meetingTime })
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="outlined"
                        startIcon={<MessageCircle size={15} />}
                        sx={{
                          borderColor: PALETTE.emeraldBorder,
                          borderWidth: '1.5px',
                          color: PALETTE.forest,
                          fontFamily: FONT_BODY,
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textTransform: 'none',
                          borderRadius: '12px',
                        }}
                      >
                        WhatsApp Follow-Up
                      </Button>
                    </>
                  );
                })()}
              </Stack>
            )}
          </Stack>

          {optedOut && parsedWithdraw && (
            <Box
              sx={{
                px: 1.5,
                py: 1.1,
                mb: 1.5,
                borderRadius: '12px',
                bgcolor: 'rgba(100, 116, 139, 0.09)',
                border: '1.5px solid rgba(100, 116, 139, 0.28)',
              }}
            >
              <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
                Opted out: {app.emailOptOutAt ? formatDateTime(app.emailOptOutAt) : 'Closed'} · Reason: {parsedWithdraw.label}
                {parsedWithdraw.note ? ` — "${parsedWithdraw.note}"` : ''}
                {app.futureBatchOk ? ' · Open Next Batch' : ''}
              </Typography>
            </Box>
          )}

          {(!app.isCompleted && (reminderFeedback || app.reminderSentAt)) || app.waOfficeHourSentAt ? (
            <Stack spacing={1} sx={{ mb: 1.5 }}>
              {!app.isCompleted && app.reminderSentAt && (
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#92400E' }}>
                  Last email reminder sent: {formatDateTime(app.reminderSentAt)} ({app.reminderCount} total)
                </Typography>
              )}
              {app.waOfficeHourSentAt && (
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: PALETTE.forest }}>
                  Last WhatsApp sent: {formatDateTime(app.waOfficeHourSentAt)}
                  {app.waOfficeHourSession ? ` (Session ${app.waOfficeHourSession})` : ''}
                </Typography>
              )}
              {!app.isCompleted && reminderFeedback && (
                <Alert
                  severity={reminderFeedback.type}
                  sx={{ py: 0.25, px: 1.5, borderRadius: '10px', fontSize: '0.82rem' }}
                >
                  {reminderFeedback.text}
                </Alert>
              )}
            </Stack>
          ) : null}

          {/* Compact Metadata Grid */}
          <Grid container spacing={1.2}>
            {[
              { label: 'Email', value: app.email || 'Not entered yet' },
              {
                label: 'WhatsApp',
                value: app.whatsappPhone || 'Not entered yet',
                href: waDigits ? `https://wa.me/${waDigits}` : undefined,
              },
              {
                label: 'DOB & Gender',
                value: `${app.dateOfBirth ? formatDisplayDate(app.dateOfBirth) : '—'}${ageLabel ? ` (${ageLabel})` : ''} · ${app.gender || '—'}`,
              },
              {
                label: 'Start & Duration',
                value: `${app.availableStartDate ? formatDisplayDate(app.availableStartDate) : '—'} · ${
                  app.plannedDuration ? DURATION_LABELS[app.plannedDuration] || app.plannedDuration : '—'
                }`,
              },
              {
                label: 'Readiness',
                value: `Collab ${app.collaborationScore !== null ? `${app.collaborationScore}/10` : '—'} · Laptop: ${
                  app.hasLaptop === null ? '—' : app.hasLaptop ? 'Yes' : 'No'
                } · Flatmate: ${app.flatmateOk === null ? '—' : app.flatmateOk ? 'Yes' : 'No'}`,
              },
              {
                label: app.isCompleted ? 'Submitted' : `Last Active (Page ${app.currentPage}/4)`,
                value: formatDateTime(app.isCompleted ? app.submittedAt || app.createdAt : app.updatedAt),
              },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                <Box
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: '12px',
                    bgcolor: 'rgba(255, 255, 255, 0.85)',
                    border: `1.5px solid ${PALETTE.glassBorder}`,
                  }}
                >
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: PALETTE.inkSubtle }}>
                    {item.label}
                  </Typography>
                  {item.href ? (
                    <Typography
                      component="a"
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: PALETTE.emerald,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                        '&:hover': { textDecoration: 'underline' },
                      }}
                    >
                      {item.value} <ExternalLink size={12} />
                    </Typography>
                  ) : (
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, color: PALETTE.ink, wordBreak: 'break-word' }}>
                      {item.value}
                    </Typography>
                  )}
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Completed Applicant Meeting Invite & Custom Message Composer */}
        {app.isCompleted && (
          <Box
            sx={{
              p: 2.25,
              borderRadius: '18px',
              bgcolor: 'rgba(255, 255, 255, 0.96)',
              border: `1.5px solid ${PALETTE.emeraldBorder}`,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 1.5 }}
            >
              <Box>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                  <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '0.98rem', color: PALETTE.ink }}>
                    Meeting Invite &amp; Custom Message
                  </Typography>
                  {(app.personalAntiAiPasted || app.boyStoryPasted) && (
                    <Chip
                      label="AI / Paste Flagged — Custom Note Pre-Loaded"
                      size="small"
                      sx={{
                        fontFamily: FONT_BODY,
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        bgcolor: PALETTE.amberGlass,
                        color: '#92400E',
                        border: `1.5px solid ${PALETTE.amberBorder}`,
                      }}
                    />
                  )}
                </Stack>
                <Typography sx={{ fontSize: '0.8rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                  {app.meetingInviteSentAt
                    ? `Invite stamped at ${formatDateTime(app.meetingInviteSentAt)} · Status: ${statusMeta.label}`
                    : 'Not yet invited — customize the note below and send by Email or WhatsApp.'}
                </Typography>
              </Box>

              <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  size="small"
                  variant={inviteMode === 'standard' ? 'contained' : 'outlined'}
                  onClick={() => handleSwitchInviteMode(app, 'standard')}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    bgcolor: inviteMode === 'standard' ? PALETTE.forest : '#FFFFFF',
                    color: inviteMode === 'standard' ? '#FFFFFF' : PALETTE.ink,
                    borderColor: PALETTE.glassBorderStrong,
                    '&:hover': { bgcolor: inviteMode === 'standard' ? PALETTE.emerald : 'rgba(15,23,42,0.04)' },
                  }}
                >
                  Standard 6 PM Invite
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant={inviteMode === 'ai_personal' ? 'contained' : 'outlined'}
                  onClick={() => handleSwitchInviteMode(app, 'ai_personal')}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    bgcolor: inviteMode === 'ai_personal' ? PALETTE.amber : '#FFFFFF',
                    color: inviteMode === 'ai_personal' ? '#FFFFFF' : '#92400E',
                    borderColor: PALETTE.amberBorder,
                    '&:hover': { bgcolor: inviteMode === 'ai_personal' ? '#B45309' : PALETTE.amberGlass },
                  }}
                >
                  Custom / AI-Note Invite
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant={inviteMode === 'reject_overqualified' ? 'contained' : 'outlined'}
                  onClick={() => handleSwitchInviteMode(app, 'reject_overqualified')}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    bgcolor: inviteMode === 'reject_overqualified' ? '#B91C1C' : '#FFFFFF',
                    color: inviteMode === 'reject_overqualified' ? '#FFFFFF' : '#B91C1C',
                    borderColor: 'rgba(220, 38, 38, 0.35)',
                    '&:hover': {
                      bgcolor: inviteMode === 'reject_overqualified' ? '#991B1B' : 'rgba(220, 38, 38, 0.08)',
                    },
                  }}
                >
                  Overqualified Rejection
                </Button>
              </Stack>
            </Stack>

            <Stack spacing={1.25}>
              <TextField
                fullWidth
                size="small"
                label="Email Subject"
                value={inviteSubject}
                onChange={(e) => setInviteSubject(e.target.value)}
                slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '15px' } } }}
              />
              <TextField
                fullWidth
                multiline
                minRows={5}
                label="Personal Message (sent identically via Email & WhatsApp)"
                value={inviteBody}
                onChange={(e) => setInviteBody(e.target.value)}
                helperText="Edits above apply to both Send Custom Invite Email and Send This Message on WhatsApp."
                slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '15px', lineHeight: 1.55 } } }}
              />

              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', pt: 0.25 }}>
                <Button
                  type="button"
                  variant="contained"
                  disabled={optedOut || !app.email || sendingInvite || !inviteSubject.trim() || !inviteBody.trim()}
                  startIcon={sendingInvite ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                  onClick={() => handleSendCustomMeetingInvite(app)}
                  sx={{
                    bgcolor: inviteMode === 'reject_overqualified' ? '#B91C1C' : PALETTE.forest,
                    color: '#FFFFFF',
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                    borderRadius: '12px',
                    px: 2,
                    py: 1,
                    '&:hover': { bgcolor: inviteMode === 'reject_overqualified' ? '#991B1B' : PALETTE.emerald },
                  }}
                >
                  {sendingInvite
                    ? 'Sending…'
                    : inviteMode === 'reject_overqualified'
                      ? 'Send Rejection Email & Mark Rejected'
                      : 'Send Custom Invite Email'}
                </Button>

                {!optedOut && waDigits && (
                  <Button
                    component="a"
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(inviteBody)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    startIcon={<MessageCircle size={15} />}
                    sx={{
                      borderColor: PALETTE.emeraldBorder,
                      borderWidth: '1.5px',
                      color: PALETTE.forest,
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                    }}
                  >
                    Send This Message on WhatsApp
                  </Button>
                )}

                {!optedOut && waDigits && inviteMode !== 'reject_overqualified' && (
                  <Button
                    component="a"
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      buildCompletedTodayCorrectionWhatsApp({
                        fullName: app.fullName,
                        meetingLink,
                        meetingTime,
                      })
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    startIcon={<Clock size={15} />}
                    sx={{
                      borderColor: PALETTE.amberBorder,
                      borderWidth: '1.5px',
                      color: '#92400E',
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                      '&:hover': { bgcolor: PALETTE.amberGlass, borderColor: PALETTE.amber },
                    }}
                  >
                    WhatsApp Today Correction
                  </Button>
                )}

                {inviteMode !== 'reject_overqualified' && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={optedOut || stampingInvite}
                    startIcon={stampingInvite ? <CircularProgress size={14} /> : <Check size={15} />}
                    onClick={() => handleStampMeetingInvited(app)}
                    sx={{
                      borderColor: PALETTE.glassBorderStrong,
                      borderWidth: '1.5px',
                      color: PALETTE.inkMuted,
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                    }}
                  >
                    {stampingInvite ? 'Stamping…' : 'Stamp Invited (WhatsApp Only)'}
                  </Button>
                )}
              </Stack>

              {inviteFeedback && (
                <Alert
                  severity={inviteFeedback.type}
                  onClose={() => setInviteFeedback(null)}
                  sx={{ borderRadius: '12px', fontSize: '0.83rem' }}
                >
                  {inviteFeedback.text}
                </Alert>
              )}
            </Stack>
          </Box>
        )}

        {/* Video Audition & School/Age Proof Row */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Box
              sx={{
                p: 2,
                borderRadius: '18px',
                bgcolor: 'rgba(255, 255, 255, 0.92)',
                border: `1.5px solid ${PALETTE.glassBorder}`,
                height: '100%',
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.2, gap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Video size={17} color={PALETTE.emerald} />
                  <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.95rem', color: PALETTE.ink }}>
                    60s Contrarian Video Audition
                  </Typography>
                </Stack>
                <Chip
                  label={app.videoMethod === 'r2_upload' ? 'Direct Video' : 'External / Drive'}
                  size="small"
                  sx={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    bgcolor: PALETTE.emeraldGlass,
                    color: PALETTE.forest,
                    border: `1.5px solid ${PALETTE.emeraldBorder}`,
                  }}
                />
              </Stack>

              {app.videoUrl ? (
                <Stack spacing={1.2}>
                  {playableVideo ? (
                    <Box
                      component="video"
                      controls
                      preload="metadata"
                      src={app.videoUrl}
                      sx={{
                        width: '100%',
                        maxHeight: 280,
                        borderRadius: '12px',
                        bgcolor: '#0F172A',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                      }}
                    />
                  ) : (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: '12px',
                        bgcolor: 'rgba(15, 23, 42, 0.03)',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.84rem', color: PALETTE.inkMuted, mb: 1 }}>
                        Submitted via external link ({app.videoMethod.replace(/_/g, ' ')}). Open in a new tab to review.
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: '0.76rem',
                          color: PALETTE.inkSubtle,
                          wordBreak: 'break-all',
                        }}
                      >
                        {app.videoUrl}
                      </Typography>
                    </Box>
                  )}

                  <Button
                    component="a"
                    href={app.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    size="small"
                    startIcon={<ExternalLink size={14} />}
                    sx={{
                      alignSelf: 'flex-start',
                      borderRadius: '10px',
                      borderColor: PALETTE.emeraldBorder,
                      borderWidth: '1.5px',
                      color: PALETTE.forest,
                      fontWeight: 700,
                      textTransform: 'none',
                    }}
                  >
                    Open Video in New Tab
                  </Button>
                </Stack>
              ) : (
                <Typography sx={{ fontSize: '0.84rem', color: PALETTE.inkSubtle }}>No video URL attached.</Typography>
              )}
            </Box>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Box
              sx={{
                p: 2,
                borderRadius: '18px',
                bgcolor: 'rgba(255, 255, 255, 0.92)',
                border: `1.5px solid ${PALETTE.glassBorder}`,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.2 }}>
                  <FileText size={17} color={PALETTE.emerald} />
                  <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.95rem', color: PALETTE.ink }}>
                    School &amp; Age Proof
                  </Typography>
                </Stack>

                {app.schoolAgeProofUrl ? (
                  proofIsImage ? (
                    <Box
                      component="img"
                      src={app.schoolAgeProofUrl}
                      alt={`${app.fullName} school and age verification document`}
                      onError={() =>
                        setProofPreviewFailed((prev) => ({
                          ...prev,
                          [app.id]: true,
                        }))
                      }
                      sx={{
                        width: '100%',
                        maxHeight: 200,
                        objectFit: 'cover',
                        borderRadius: '12px',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                        mb: 1.2,
                      }}
                    />
                  ) : (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: '12px',
                        bgcolor: 'rgba(15, 23, 42, 0.03)',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                        mb: 1.2,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, color: PALETTE.ink, mb: 0.4 }}>
                        Verification Document Attached
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: PALETTE.inkSubtle, wordBreak: 'break-all' }}>
                        {app.schoolAgeProofUrl}
                      </Typography>
                    </Box>
                  )
                ) : (
                  <Typography sx={{ fontSize: '0.84rem', color: PALETTE.inkSubtle }}>No document uploaded.</Typography>
                )}
              </Box>

              {app.schoolAgeProofUrl && (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Button
                    component="a"
                    href={app.schoolAgeProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    size="small"
                    startIcon={<ExternalLink size={14} />}
                    sx={{
                      borderRadius: '10px',
                      borderColor: PALETTE.emeraldBorder,
                      borderWidth: '1.5px',
                      color: PALETTE.forest,
                      fontWeight: 700,
                      textTransform: 'none',
                    }}
                  >
                    View Proof
                  </Button>
                  <Button
                    component="a"
                    href={app.schoolAgeProofUrl}
                    download
                    variant="outlined"
                    size="small"
                    startIcon={<Download size={14} />}
                    sx={{
                      borderRadius: '10px',
                      borderColor: PALETTE.glassBorderStrong,
                      borderWidth: '1.5px',
                      color: PALETTE.ink,
                      fontWeight: 700,
                      textTransform: 'none',
                    }}
                  >
                    Download
                  </Button>
                </Stack>
              )}
            </Box>
          </Grid>
        </Grid>

        {/* Writing & Research Experience */}
        <Box
          sx={{
            p: 2.2,
            borderRadius: '18px',
            bgcolor: 'rgba(255, 255, 255, 0.94)',
            border: `1.5px solid ${app.writingExperience ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.9 }}>
            <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.95rem', color: PALETTE.ink }}>
              Writing &amp; Research Experience
            </Typography>
            <Chip
              label={app.writingExperience ? `${countWords(app.writingExperience)} words` : 'Optional'}
              size="small"
              sx={{
                fontSize: '0.7rem',
                fontWeight: 700,
                bgcolor: app.writingExperience ? PALETTE.emeraldGlass : 'rgba(100, 116, 139, 0.08)',
                color: app.writingExperience ? PALETTE.forest : PALETTE.inkSubtle,
                border: `1.5px solid ${app.writingExperience ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
              }}
            />
          </Stack>
          <Typography
            sx={{
              fontFamily: FONT_PROSE,
              fontSize: '0.95rem',
              lineHeight: 1.65,
              color: app.writingExperience ? PALETTE.ink : PALETTE.inkSubtle,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {app.writingExperience || 'No prior writing experience or links shared.'}
          </Typography>
        </Box>

        {/* Side-by-Side 3 Writing Prompts */}
        <Box>
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.98rem', color: PALETTE.ink, mb: 1.2 }}>
            Editorial Prompts Comparison
          </Typography>
          <Grid container spacing={1.8}>
            {[
              {
                title: 'Personal Prompt (50+ words)',
                text: app.personalAntiAiText,
                words: antiAiWords,
                targetLabel: `${antiAiWords} words (50 min)`,
                pasteState: app.personalAntiAiPasted ? 'Pasted' : 'Typed',
                isPasted: app.personalAntiAiPasted,
              },
              {
                title: 'Boy Story (Lived Observation)',
                text: app.boyStoryText,
                words: boyStoryWords,
                targetLabel: `${boyStoryWords} words`,
                pasteState: app.boyStoryPasted ? 'Pasted' : 'Typed',
                isPasted: app.boyStoryPasted,
              },
              {
                title: '20-Word AI Founder Search',
                text: app.aiFounderSearchText,
                words: founderSearchWords,
                targetLabel: `${founderSearchWords} words (~20 target)`,
                pasteState: null,
                isPasted: false,
              },
            ].map((prompt) => (
              <Grid key={prompt.title} size={{ xs: 12, md: 4 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    bgcolor: 'rgba(255, 255, 255, 0.94)',
                    border: `1.5px solid ${prompt.isPasted ? PALETTE.amberBorder : PALETTE.glassBorder}`,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.2,
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: '0.84rem', color: PALETTE.ink }}>
                      {prompt.title}
                    </Typography>
                    {prompt.pasteState && (
                      <Chip
                        label={prompt.pasteState}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          bgcolor: prompt.isPasted ? PALETTE.amberGlass : PALETTE.emeraldGlass,
                          color: prompt.isPasted ? '#B45309' : PALETTE.forest,
                          border: `1.5px solid ${prompt.isPasted ? PALETTE.amberBorder : PALETTE.emeraldBorder}`,
                        }}
                      />
                    )}
                  </Stack>

                  <Typography
                    sx={{
                      fontFamily: FONT_PROSE,
                      fontSize: '0.96rem',
                      lineHeight: 1.68,
                      color: PALETTE.ink,
                      flex: 1,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {prompt.text || '—'}
                  </Typography>

                  <Typography sx={{ fontSize: '0.73rem', fontWeight: 600, color: PALETTE.inkSubtle }}>
                    {prompt.targetLabel}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* All 5 Confirmed Perks Checkmarks */}
        <Box
          sx={{
            p: 2,
            borderRadius: '16px',
            bgcolor: 'rgba(255, 255, 255, 0.9)',
            border: `1.5px solid ${PALETTE.glassBorder}`,
          }}
        >
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.92rem', color: PALETTE.ink, mb: 1.2 }}>
            Confirmed Residency Perks &amp; Terms ({Object.values(app.confirmedPerks || {}).filter(Boolean).length}/5)
          </Typography>
          <Grid container spacing={1}>
            {PERK_ITEMS.map((perk) => {
              const checked = Boolean(app.confirmedPerks?.[perk.key]);
              return (
                <Grid key={perk.key} size={{ xs: 12, sm: 6 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      alignItems: 'center',
                      p: 1,
                      borderRadius: '12px',
                      bgcolor: checked ? 'rgba(16, 185, 129, 0.07)' : 'rgba(100, 116, 139, 0.06)',
                      border: `1.5px solid ${checked ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                    }}
                  >
                    <CheckCircle2 size={16} color={checked ? PALETTE.emerald : PALETTE.inkSubtle} style={{ flexShrink: 0 }} />
                    <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: checked ? PALETTE.ink : PALETTE.inkSubtle }}>
                      {perk.label}
                    </Typography>
                  </Stack>
                </Grid>
              );
            })}
          </Grid>
        </Box>

        {/* Editorial Decision & Review Controls */}
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            borderRadius: '18px',
            bgcolor: 'rgba(255, 255, 255, 0.95)',
            border: `1.5px solid ${PALETTE.emeraldBorder}`,
          }}
        >
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.98rem', color: PALETTE.ink, mb: 1.8 }}>
            Shortlist Decision &amp; Notes
          </Typography>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: PALETTE.inkMuted, mb: 0.7 }}>
                Star Rating (1–5)
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (draftRating ?? 0) >= star;
                  return (
                    <IconButton
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5 stars`}
                      onClick={() => setDraftRating(draftRating === star ? null : star)}
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '11px',
                        bgcolor: active ? PALETTE.amberGlass : 'rgba(15, 23, 42, 0.03)',
                        border: `1.5px solid ${active ? PALETTE.amberBorder : PALETTE.glassBorder}`,
                        color: active ? PALETTE.amber : PALETTE.inkSubtle,
                      }}
                    >
                      <Star size={18} fill={active ? PALETTE.amber : 'none'} />
                    </IconButton>
                  );
                })}
                {draftRating !== null && (
                  <Button
                    size="small"
                    onClick={() => setDraftRating(null)}
                    sx={{ fontSize: '0.75rem', color: PALETTE.inkSubtle, textTransform: 'none' }}
                  >
                    Clear
                  </Button>
                )}
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Pipeline Status"
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value as WriterApplicationStatus)}
                slotProps={{ input: { sx: { borderRadius: '12px', fontSize: '16px' } } }}
              >
                {Object.entries(STATUS_META).map(([key, meta]) => (
                  <MenuItem key={key} value={key}>
                    {meta.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Internal Editorial Notes"
                placeholder="Observations on voice, story authenticity, video clarity, or preferred sprint week..."
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                slotProps={{ input: { sx: { borderRadius: '14px', fontSize: '16px' } } }}
              />
            </Grid>
          </Grid>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, mt: 2 }}
          >
            <Box>
              {saveFeedback && (
                <Alert
                  severity={saveFeedback.type}
                  sx={{ py: 0.25, px: 1.5, borderRadius: '10px', fontSize: '0.82rem' }}
                >
                  {saveFeedback.text}
                </Alert>
              )}
            </Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {!optedOut &&
                app.status !== 'rejected' &&
                app.status !== 'on_site' &&
                app.status !== 'retained' && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={archivingNotMovingForward || savingReview}
                    startIcon={archivingNotMovingForward ? <CircularProgress size={15} color="inherit" /> : undefined}
                    onClick={() => handleMarkNotMovingForward(app)}
                    sx={{
                      borderColor: 'rgba(100, 116, 139, 0.35)',
                      borderWidth: '1.5px',
                      color: '#475569',
                      borderRadius: '12px',
                      px: 2,
                      py: 1,
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: 'rgba(100, 116, 139, 0.08)',
                        borderColor: '#475569',
                      },
                    }}
                  >
                    {archivingNotMovingForward ? 'Closing…' : 'Not Moving Forward (No Email)'}
                  </Button>
                )}
              <Button
                type="button"
                variant="contained"
                disabled={savingReview || archivingNotMovingForward}
                startIcon={savingReview ? <CircularProgress size={16} color="inherit" /> : <Save size={16} />}
                onClick={handleSaveReview}
                sx={{
                  bgcolor: PALETTE.forest,
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  px: 3,
                  py: 1.1,
                  fontFamily: FONT_BODY,
                  fontWeight: 700,
                  textTransform: 'none',
                  '&:hover': { bgcolor: PALETTE.emerald },
                }}
              >
                {savingReview ? 'Saving...' : 'Save Review'}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    );
  };

  return (
    <Box
      sx={{
        minHeight: '100svh',
        bgcolor: PALETTE.ground,
        position: 'relative',
        overflowX: 'hidden',
        pt: { xs: 13, md: 16 },
        pb: 12,
        fontFamily: FONT_BODY,
        backgroundImage: [
          'radial-gradient(ellipse 75% 50% at 15% 5%, rgba(16, 185, 129, 0.12) 0%, transparent 65%)',
          'radial-gradient(ellipse 60% 45% at 85% 12%, rgba(217, 119, 6, 0.08) 0%, transparent 60%)',
        ].join(', '),
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 5 } }}>
        {!unlockedPasscode ? (
          <Paper
            elevation={0}
            component="form"
            onSubmit={handleUnlock}
            sx={{
              ...GLASS_CARD_SX,
              maxWidth: 460,
              mx: 'auto',
              mt: { xs: 2, sm: 5 },
              p: { xs: 3, sm: 4 },
              textAlign: 'center',
              borderRadius: '24px',
              border: `1.5px solid ${PALETTE.emeraldBorder}`,
            }}
          >
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '16px',
                bgcolor: PALETTE.forest,
                color: '#FDE68A',
                display: 'grid',
                placeItems: 'center',
                mx: 'auto',
                mb: 2,
                border: '1.5px solid rgba(255, 255, 255, 0.18)',
              }}
            >
              <Lock size={24} />
            </Box>

            <Typography
              sx={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 800,
                fontSize: '1.55rem',
                color: PALETTE.ink,
                letterSpacing: '-0.02em',
                mb: 0.75,
              }}
            >
              Shortlist Review Desk
            </Typography>
            <Typography sx={{ color: PALETTE.inkMuted, fontSize: '0.9rem', lineHeight: 1.55, mb: 3 }}>
              Private FoodNerve × Darkpore editorial desk for triaging residency writers, inspecting audition videos, and tracking voluntary referrals.
            </Typography>

            {authError && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', textAlign: 'left' }}>
                {authError}
              </Alert>
            )}

            <Box sx={{ mb: 2, textAlign: 'left' }}>
              <Stack direction="row" spacing={0.75} sx={{ mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: PALETTE.inkMuted, mr: 0.5 }}>
                  Signing in as:
                </Typography>
                {['Mr Ifiok', 'Dr Adefolami'].map((preset) => {
                  const active = reviewerName.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <Chip
                      key={preset}
                      label={preset}
                      size="small"
                      onClick={() => updateReviewerName(preset)}
                      sx={{
                        fontFamily: FONT_BODY,
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        bgcolor: active ? PALETTE.emeraldGlass : 'rgba(15, 23, 42, 0.04)',
                        color: active ? PALETTE.forest : PALETTE.inkMuted,
                        border: `1.5px solid ${active ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                      }}
                    />
                  );
                })}
              </Stack>
              <TextField
                label="Reviewer Name (shown on public live status)"
                fullWidth
                size="small"
                value={reviewerName}
                onChange={(e) => updateReviewerName(e.target.value)}
                slotProps={{ input: { sx: { borderRadius: '13px', fontSize: '15px' } } }}
              />
            </Box>

            <TextField
              type={showPasscode ? 'text' : 'password'}
              label="Editorial Passcode"
              fullWidth
              required
              autoComplete="current-password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              sx={{ mb: 2.2 }}
              slotProps={{
                input: {
                  sx: { borderRadius: '13px', fontSize: '16px' },
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                        onClick={() => setShowPasscode((prev) => !prev)}
                        edge="end"
                      >
                        {showPasscode ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              sx={{
                bgcolor: PALETTE.emerald,
                color: '#FFFFFF',
                borderRadius: '13px',
                py: 1.35,
                fontFamily: FONT_BODY,
                fontWeight: 700,
                fontSize: '0.95rem',
                textTransform: 'none',
                boxShadow: '0 8px 22px rgba(5, 150, 105, 0.24)',
                '&:hover': { bgcolor: PALETTE.forest },
              }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : 'Unlock Review Desk'}
            </Button>
          </Paper>
        ) : (
          <Stack spacing={3}>
            {/* Top Command Header */}
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' } }}
            >
              <Box>
                <Button
                  component={Link}
                  href="/innovations/writers"
                  startIcon={<ArrowLeft size={15} />}
                  size="small"
                  sx={{ color: PALETTE.inkMuted, px: 0, mb: 0.4, textTransform: 'none', fontWeight: 600 }}
                >
                  Back to public application page
                </Button>
                <Typography
                  sx={{
                    fontFamily: FONT_DISPLAY,
                    fontWeight: 800,
                    fontSize: { xs: '1.65rem', sm: '2.1rem' },
                    color: PALETTE.ink,
                    letterSpacing: '-0.025em',
                  }}
                >
                  Writers Residency Shortlist Desk
                </Typography>
              </Box>

              <Stack direction="row" spacing={1.2} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                  variant={browserAlertsEnabled ? 'contained' : 'outlined'}
                  startIcon={browserAlertsEnabled ? <BellRing size={15} /> : <Bell size={15} />}
                  onClick={handleToggleBrowserAlerts}
                  sx={{
                    borderRadius: '12px',
                    borderColor: browserAlertsEnabled ? PALETTE.forest : PALETTE.glassBorderStrong,
                    borderWidth: '1.5px',
                    bgcolor: browserAlertsEnabled ? PALETTE.forest : 'rgba(255,255,255,0.75)',
                    color: browserAlertsEnabled ? '#FFFFFF' : PALETTE.ink,
                    fontWeight: 700,
                    textTransform: 'none',
                    '&:hover': {
                      bgcolor: browserAlertsEnabled ? PALETTE.emerald : 'rgba(255,255,255,0.95)',
                    },
                  }}
                >
                  {browserAlertsEnabled ? 'Alerts On' : 'Browser Alerts'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={loading ? <CircularProgress size={14} /> : <RefreshCw size={15} />}
                  disabled={loading}
                  onClick={() => fetchAdminData(unlockedPasscode, filters, false)}
                  sx={{
                    borderRadius: '12px',
                    borderColor: PALETTE.glassBorderStrong,
                    borderWidth: '1.5px',
                    color: PALETTE.ink,
                    fontWeight: 700,
                    textTransform: 'none',
                    bgcolor: 'rgba(255,255,255,0.75)',
                  }}
                >
                  Refresh
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Download size={15} />}
                  onClick={exportCsv}
                  disabled={applications.length === 0}
                  sx={{
                    borderRadius: '12px',
                    bgcolor: PALETTE.emerald,
                    fontWeight: 700,
                    textTransform: 'none',
                    '&:hover': { bgcolor: PALETTE.forest },
                  }}
                >
                  Export CSV
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<LogOut size={15} />}
                  onClick={() => {
                    seenCompletedIdsRef.current = null;
                    setUnlockedPasscode(null);
                    setPasscode('');
                    setApplications([]);
                    setReferrals([]);
                    setStats(null);
                  }}
                  sx={{
                    borderRadius: '12px',
                    borderColor: PALETTE.glassBorderStrong,
                    borderWidth: '1.5px',
                    color: PALETTE.inkMuted,
                    fontWeight: 700,
                    textTransform: 'none',
                  }}
                >
                  Lock
                </Button>
              </Stack>
            </Stack>

            {alertsNotice && (
              <Alert
                severity={alertsNotice.type}
                onClose={() => setAlertsNotice(null)}
                icon={<BellOff size={18} />}
                sx={{ borderRadius: '14px' }}
              >
                {alertsNotice.text}
              </Alert>
            )}

            {/* KPI Summary Row */}
            <Grid container spacing={1.8}>
              {[
                {
                  label: 'Completed Apps',
                  value: String(stats?.completedCount ?? 0),
                  sub: `${stats?.incompleteCount ?? 0} incomplete (${stats?.incompleteWithEmailCount ?? 0} w/ email)`,
                  accent: PALETTE.ink,
                  icon: <Users size={18} color={PALETTE.emerald} />,
                },
                {
                  label: 'Shortlisted',
                  value: String(stats?.shortlisted ?? 0),
                  sub: 'Ready for WhatsApp check-in',
                  accent: PALETTE.emerald,
                  icon: <Sparkles size={18} color={PALETTE.emerald} />,
                },
                {
                  label: 'Invited / On-Site',
                  value: String(stats?.invitedOrOnSite ?? 0),
                  sub: 'Active Ikorodu residency cohort',
                  accent: PALETTE.forest,
                  icon: <UserCheck size={18} color={PALETTE.forest} />,
                },
                {
                  label: 'Student vs Staff',
                  value: `${stats?.studentCount ?? 0} / ${stats?.staffCount ?? 0}`,
                  sub: 'Student Writers · Staff Writers',
                  accent: PALETTE.ink,
                  icon: <Laptop size={18} color={PALETTE.emerald} />,
                },
                {
                  label: 'Ambassador Opt-Ins',
                  value: String(stats?.ambassadorCount ?? 0),
                  sub: 'FoodNerve Society campus leads',
                  accent: PALETTE.amber,
                  icon: <Award size={18} color={PALETTE.amber} />,
                },
                {
                  label: 'Referral Emails Sent',
                  value: String(stats?.referralEmailsSent ?? 0),
                  sub: `${referrals.length} total referrals logged`,
                  accent: PALETTE.emerald,
                  icon: <Mail size={18} color={PALETTE.emerald} />,
                },
              ].map((kpi) => (
                <Grid key={kpi.label} size={{ xs: 6, sm: 4, lg: 2 }}>
                  <Paper
                    elevation={0}
                    sx={{
                      ...GLASS_CARD_SX,
                      p: 2,
                      height: '100%',
                    }}
                  >
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.8 }}>
                      <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: PALETTE.inkMuted }}>
                        {kpi.label}
                      </Typography>
                      {kpi.icon}
                    </Stack>
                    <Typography
                      sx={{
                        fontFamily: FONT_DISPLAY,
                        fontWeight: 800,
                        fontSize: { xs: '1.45rem', sm: '1.75rem' },
                        color: kpi.accent,
                        lineHeight: 1.15,
                        mb: 0.4,
                      }}
                    >
                      {kpi.value}
                    </Typography>
                    <Typography sx={{ fontSize: '0.74rem', color: PALETTE.inkSubtle }}>{kpi.sub}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {/* Campus Breakdown Interactive Chips */}
            <Paper
              elevation={0}
              sx={{
                ...GLASS_CARD_SX,
                px: 2.2,
                py: 1.4,
                borderRadius: '16px',
              }}
            >
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: PALETTE.inkMuted, mr: 0.5 }}>
                  Campus Breakdown:
                </Typography>
                <Chip
                  label={`All Campuses (${stats?.total ?? applications.length})`}
                  size="small"
                  clickable
                  onClick={() => setFilters((prev) => ({ ...prev, university: '' }))}
                  sx={{
                    fontWeight: 700,
                    bgcolor: !filters.university ? PALETTE.forest : 'rgba(15,23,42,0.05)',
                    color: !filters.university ? '#FFFFFF' : PALETTE.ink,
                    border: `1.5px solid ${!filters.university ? PALETTE.forest : PALETTE.glassBorder}`,
                  }}
                />
                {universityBreakdown.map(([uni, count]) => {
                  const selected = filters.university.toLowerCase() === uni.toLowerCase();
                  return (
                    <Chip
                      key={uni}
                      label={`${uni}: ${count}`}
                      size="small"
                      clickable
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          university: selected ? '' : uni,
                        }))
                      }
                      sx={{
                        fontWeight: 700,
                        bgcolor: selected ? PALETTE.emeraldGlass : 'rgba(255,255,255,0.85)',
                        color: selected ? PALETTE.forest : PALETTE.ink,
                        border: `1.5px solid ${selected ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                      }}
                    />
                  );
                })}
              </Stack>
            </Paper>

            {/* Main Three-Tab Shell */}
            <Paper elevation={0} sx={{ ...GLASS_CARD_SX, overflow: 'hidden', borderRadius: '22px' }}>
              <Tabs
                value={activeTab}
                onChange={(_, val) => {
                  setActiveTab(val);
                  if (filters.status !== 'all') {
                    setFilters((prev) => ({ ...prev, status: 'all' }));
                  }
                }}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  bgcolor: 'rgba(6, 78, 59, 0.04)',
                  borderBottom: `1.5px solid ${PALETTE.glassBorder}`,
                  px: 1.5,
                  '& .MuiTabs-indicator': { bgcolor: PALETTE.emerald, height: 3, borderRadius: '3px 3px 0 0' },
                  '& .MuiTab-root': {
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: '0.92rem',
                    py: 1.8,
                    color: PALETTE.inkMuted,
                    '&.Mui-selected': { color: PALETTE.forest },
                  },
                }}
              >
                <Tab
                  value="pipeline"
                  icon={<Users size={16} />}
                  iconPosition="start"
                  label={`Completed (${stats?.completedCount ?? 0})`}
                />
                <Tab
                  value="incomplete"
                  icon={<Clock size={16} />}
                  iconPosition="start"
                  label={`Incomplete Drafts (${stats?.incompleteCount ?? 0})`}
                />
                <Tab
                  value="referrals"
                  icon={<Mail size={16} />}
                  iconPosition="start"
                  label={`Referrals Tracker (${referrals.length})`}
                />
              </Tabs>

              {/* TAB 1 & TAB 2: COMPLETED PIPELINE & INCOMPLETE DRAFTS */}
              {(activeTab === 'pipeline' || activeTab === 'incomplete') && (
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  {/* Shared Meeting Settings Bar */}
                  <Box
                    sx={{
                      p: 2,
                      mb: 2,
                      borderRadius: '16px',
                      bgcolor: 'rgba(255, 255, 255, 0.94)',
                      border: `1.5px solid ${PALETTE.emeraldBorder}`,
                    }}
                  >
                    <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Selection Meeting Time"
                          value={meetingTime}
                          onChange={(e) => updateMeetingTime(e.target.value)}
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '15px' } } }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 5 }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Google Meet / Video Call Link"
                          value={meetingLink}
                          onChange={(e) => updateMeetingLink(e.target.value)}
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '15px' } } }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 3 }}>
                        <Button
                          fullWidth
                          type="button"
                          variant="outlined"
                          startIcon={<Eye size={15} />}
                          onClick={() => setSamplePreviewOpen(true)}
                          sx={{
                            borderRadius: '12px',
                            borderColor: PALETTE.emeraldBorder,
                            borderWidth: '1.5px',
                            color: PALETTE.forest,
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            py: 1,
                            bgcolor: 'rgba(16, 185, 129, 0.06)',
                            '&:hover': { bgcolor: PALETTE.emeraldGlass, borderColor: PALETTE.emerald },
                          }}
                        >
                          Preview Emails
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>

                  {/* Rolling Office Hour / Weekend Onboarding Campaign */}
                  <Box
                    sx={{
                      p: 2.25,
                      mb: 2.25,
                      borderRadius: '16px',
                      bgcolor: 'rgba(16, 185, 129, 0.06)',
                      border: `1.5px solid ${PALETTE.emeraldBorder}`,
                    }}
                  >
                    <Stack spacing={1.5}>
                      <Box>
                        <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1rem', color: PALETTE.ink }}>
                          {nextOfficeHourSession.title} ({nextOfficeHourSession.shortDateLabel} &middot; 7:00 PM WAT)
                        </Typography>
                        <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                          Invite paused applicants to ask live Q&amp;A (weekends count toward 5 days, Day-1 flat updates, &amp; calendar reminder) while keeping the form required.
                        </Typography>
                      </Box>

                      <Grid container spacing={1.5}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Office Hour Time Label"
                            value={officeHourTime}
                            onChange={(e) => setOfficeHourTime(e.target.value)}
                            slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '14px' } } }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Office Hour Google Meet Link"
                            value={officeHourLink}
                            onChange={(e) => setOfficeHourLink(e.target.value)}
                            slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '14px' } } }}
                          />
                        </Grid>
                      </Grid>

                      <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                        {(
                          [
                            { id: 'all', label: 'All Genders' },
                            { id: 'male', label: 'Men Only' },
                            { id: 'female', label: 'Women Only' },
                          ] as Array<{ id: OfficeHourGenderFilter; label: string }>
                        ).map((opt) => {
                          const active = officeHourGender === opt.id;
                          return (
                            <Chip
                              key={opt.id}
                              label={opt.label}
                              size="small"
                              onClick={() => setOfficeHourGender(opt.id)}
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                bgcolor: active ? PALETTE.forest : '#FFFFFF',
                                color: active ? '#FFFFFF' : PALETTE.inkMuted,
                                border: `1.5px solid ${active ? PALETTE.forest : PALETTE.glassBorder}`,
                              }}
                            />
                          );
                        })}
                        <Chip
                          label={`Lagos & Ogun Only: ${officeHourLagosOnly ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setOfficeHourLagosOnly((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: officeHourLagosOnly ? PALETTE.emeraldGlass : '#FFFFFF',
                            color: officeHourLagosOnly ? PALETTE.forest : PALETTE.inkMuted,
                            border: `1.5px solid ${officeHourLagosOnly ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                          }}
                        />
                        <Chip
                          label={`Adults 18–26 Only: ${officeHourAdultsOnly ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setOfficeHourAdultsOnly((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: officeHourAdultsOnly ? PALETTE.emeraldGlass : '#FFFFFF',
                            color: officeHourAdultsOnly ? PALETTE.forest : PALETTE.inkMuted,
                            border: `1.5px solid ${officeHourAdultsOnly ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                          }}
                        />
                        <Chip
                          label={`Include Silent Completed: ${officeHourIncludeSilentCompleted ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setOfficeHourIncludeSilentCompleted((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: officeHourIncludeSilentCompleted ? 'rgba(37, 99, 235, 0.12)' : '#FFFFFF',
                            color: officeHourIncludeSilentCompleted ? '#1D4ED8' : PALETTE.inkMuted,
                            border: `1.5px solid ${officeHourIncludeSilentCompleted ? 'rgba(37, 99, 235, 0.35)' : PALETTE.glassBorder}`,
                          }}
                        />
                        <Chip
                          label={`Filter List Below: ${applyOfficeHourFilterToList ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setApplyOfficeHourFilterToList((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: applyOfficeHourFilterToList ? PALETTE.forest : '#FFFFFF',
                            color: applyOfficeHourFilterToList ? '#FFFFFF' : PALETTE.inkMuted,
                            border: `1.5px solid ${applyOfficeHourFilterToList ? PALETTE.forest : PALETTE.glassBorder}`,
                          }}
                        />
                        {waSentIds.size > 0 && (
                          <>
                            <Chip
                              label={`Hide WA Sent (${waSentIds.size}): ${hideWaSentInList ? 'ON' : 'OFF'}`}
                              size="small"
                              onClick={() => setHideWaSentInList((v) => !v)}
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                bgcolor: hideWaSentInList ? PALETTE.amber : '#FFFFFF',
                                color: hideWaSentInList ? '#FFFFFF' : PALETTE.inkMuted,
                                border: `1.5px solid ${hideWaSentInList ? PALETTE.amber : PALETTE.glassBorder}`,
                              }}
                            />
                            <Chip
                              label="Reset WA Sent"
                              size="small"
                              onClick={clearWaSent}
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                bgcolor: '#FFFFFF',
                                color: PALETTE.inkSubtle,
                                border: `1.5px solid ${PALETTE.glassBorder}`,
                              }}
                            />
                          </>
                        )}
                        {activeTab === 'incomplete' && (
                          <Chip
                            label={`Show Withdrawn / Opted Out (${withdrawnDraftCount})`}
                            size="small"
                            onClick={() => setShowWithdrawnDrafts((v) => !v)}
                            sx={{
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              bgcolor: showWithdrawnDrafts ? '#334155' : '#FFFFFF',
                              color: showWithdrawnDrafts ? '#FFFFFF' : PALETTE.inkMuted,
                              border: `1.5px solid ${showWithdrawnDrafts ? '#334155' : PALETTE.glassBorder}`,
                            }}
                          />
                        )}
                      </Stack>

                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        <Button
                          type="button"
                          variant="outlined"
                          startIcon={<Eye size={15} />}
                          onClick={() => {
                            setSamplePreviewTab('office_hour');
                            setSamplePreviewOpen(true);
                          }}
                          sx={{
                            borderRadius: '12px',
                            borderColor: PALETTE.emeraldBorder,
                            borderWidth: '1.5px',
                            color: PALETTE.forest,
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            bgcolor: '#FFFFFF',
                          }}
                        >
                          Preview Email
                        </Button>
                        <Button
                          type="button"
                          variant="contained"
                          disabled={sendingOfficeHour}
                          startIcon={sendingOfficeHour ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                          onClick={handleSendOfficeHourInvites}
                          sx={{
                            bgcolor: PALETTE.forest,
                            color: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            px: 2.2,
                            '&:hover': { bgcolor: PALETTE.emerald },
                          }}
                        >
                          {sendingOfficeHour
                            ? 'Sending…'
                            : activeTab === 'incomplete' && !officeHourIncludeSilentCompleted
                              ? `Send Office Hour (${officeHourMatchingCount})`
                              : 'Send Office Hour'}
                        </Button>
                      </Stack>

                      {officeHourFeedback && (
                        <Alert
                          severity={officeHourFeedback.type}
                          onClose={() => setOfficeHourFeedback(null)}
                          sx={{ borderRadius: '12px' }}
                        >
                          {officeHourFeedback.text}
                        </Alert>
                      )}
                    </Stack>
                  </Box>

                  {activeTab === 'pipeline' && (
                    <Box
                      sx={{
                        p: 2.25,
                        mb: 2.25,
                        borderRadius: '16px',
                        bgcolor: 'rgba(6, 78, 59, 0.04)',
                        border: `1.5px solid ${PALETTE.emeraldBorder}`,
                      }}
                    >
                      <Stack spacing={1.5}>
                        <Box>
                          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1rem', color: PALETTE.ink }}>
                            Today 6 PM Meeting Invites
                          </Typography>
                          <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.35 }}>
                            Invite completed applicants in bulk, open AI-flagged submissions for custom notes, or send the live-countdown &ldquo;Today at 6 PM&rdquo; correction to all completed applicants.
                          </Typography>
                          <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', mt: 1.25 }}>
                            <Chip
                              label={`Invited (Stamped): ${completedInviteSummary.invitedStamped}`}
                              size="small"
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.73rem',
                                bgcolor: PALETTE.emeraldGlass,
                                color: PALETTE.forest,
                                border: `1.5px solid ${PALETTE.emeraldBorder}`,
                              }}
                            />
                            <Chip
                              label={`Pending (Standard): ${completedInviteSummary.pendingClean}`}
                              size="small"
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.73rem',
                                bgcolor: 'rgba(37, 99, 235, 0.09)',
                                color: '#1D4ED8',
                                border: '1.5px solid rgba(37, 99, 235, 0.28)',
                              }}
                            />
                            <Chip
                              label={`Pending (AI/Paste Flagged): ${completedInviteSummary.pendingAiFlagged}`}
                              size="small"
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.73rem',
                                bgcolor: PALETTE.amberGlass,
                                color: '#92400E',
                                border: `1.5px solid ${PALETTE.amberBorder}`,
                              }}
                            />
                          </Stack>
                          <FormControlLabel
                            sx={{ mt: 1 }}
                            control={
                              <Switch
                                checked={skipAiFlaggedInBulk}
                                onChange={(e) => setSkipAiFlaggedInBulk(e.target.checked)}
                                color="warning"
                              />
                            }
                            label={
                              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: PALETTE.ink }}>
                                Skip AI/Paste-flagged applicants in bulk send (write custom messages for them first)
                              </Typography>
                            }
                          />
                        </Box>

                        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          <Button
                            type="button"
                            variant="contained"
                            disabled={
                              bulkCompletedInviting ||
                              bulkCompletedCorrecting ||
                              completedInviteSummary.completedTotal === 0
                            }
                            startIcon={
                              bulkCompletedCorrecting ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <Clock size={15} />
                              )
                            }
                            onClick={handleSendCompletedTodayCorrection}
                            sx={{
                              bgcolor: PALETTE.amber,
                              color: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: '#B45309' },
                            }}
                          >
                            {bulkCompletedCorrecting
                              ? 'Sending Corrections…'
                              : 'Send 6 PM Correction'}
                          </Button>
                          <Button
                            type="button"
                            variant="contained"
                            disabled={
                              bulkCompletedInviting ||
                              bulkCompletedCorrecting ||
                              (skipAiFlaggedInBulk ? completedInviteSummary.pendingClean === 0 : completedInviteSummary.pendingAny === 0)
                            }
                            startIcon={bulkCompletedInviting ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                            onClick={handleBulkCompletedInvites}
                            sx={{
                              bgcolor: PALETTE.forest,
                              color: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: PALETTE.emerald },
                            }}
                          >
                            {bulkCompletedInviting
                              ? 'Sending Invites…'
                              : 'Email Uninvited'}
                          </Button>
                        </Stack>
                      </Stack>

                      {bulkCompletedFeedback && (
                        <Alert
                          severity={bulkCompletedFeedback.type}
                          onClose={() => setBulkCompletedFeedback(null)}
                          sx={{ mt: 1.5, borderRadius: '12px' }}
                        >
                          {bulkCompletedFeedback.text}
                        </Alert>
                      )}
                    </Box>
                  )}

                  {activeTab === 'incomplete' && (
                    <Box
                      sx={{
                        p: 2.25,
                        mb: 2.25,
                        borderRadius: '16px',
                        bgcolor: 'rgba(217, 119, 6, 0.06)',
                        border: `1.5px solid ${PALETTE.amberBorder}`,
                      }}
                    >
                      <Stack spacing={1.5}>
                        <Box>
                          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1rem', color: PALETTE.ink }}>
                            Stage-Aware Recovery Campaign (Today 6 PM Deadline + Live Call Option)
                          </Typography>
                          <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.35 }}>
                            Every email &amp; WhatsApp note tells them today&apos;s meeting is at 6 PM, invites them to finish or message you, and offers a quick live video call if uploading the 60s video is blocking them.
                          </Typography>
                          <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', mt: 1.25 }}>
                            {(
                              [
                                ['Stopped at 60s Video', draftStageSummary.video_stuck, 'error'],
                                ['Stopped at ID Proof', draftStageSummary.proof_stuck, 'warning'],
                                ['Stopped on Page 3', draftStageSummary.page3_writing, 'error'],
                                ['Stopped on Page 2', draftStageSummary.page2_prompt, 'info'],
                                ['Stopped on Page 1', draftStageSummary.page1_profile, 'default'],
                              ] as Array<[string, number, DraftStageInfo['chipColor']]>
                            ).map(([label, count, color]) => (
                              <Chip
                                key={label}
                                label={`${label}: ${count}`}
                                size="small"
                                sx={{
                                  fontFamily: FONT_BODY,
                                  fontWeight: 700,
                                  fontSize: '0.73rem',
                                  bgcolor: STAGE_CHIP_STYLE[color].bg,
                                  color: STAGE_CHIP_STYLE[color].color,
                                  border: `1.5px solid ${STAGE_CHIP_STYLE[color].border}`,
                                }}
                              />
                            ))}
                          </Stack>
                        </Box>

                        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          <Button
                            type="button"
                            variant="contained"
                            disabled={
                              bulkReminderScope !== null ||
                              bulkIncompleteCorrecting ||
                              draftStageSummary.allIncompleteWithEmail === 0
                            }
                            startIcon={
                              bulkIncompleteCorrecting ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <Clock size={15} />
                              )
                            }
                            onClick={handleSendIncompleteTodayCorrection}
                            sx={{
                              bgcolor: '#B45309',
                              color: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: '#92400E' },
                            }}
                          >
                            {bulkIncompleteCorrecting
                              ? 'Sending Corrections…'
                              : 'Send 6 PM Correction'}
                          </Button>
                          <Button
                            type="button"
                            variant="contained"
                            disabled={
                              bulkReminderScope !== null ||
                              bulkIncompleteCorrecting ||
                              draftStageSummary.allIncompleteWithEmail === 0
                            }
                            startIcon={
                              bulkReminderScope === 'all_incomplete' ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <Send size={15} />
                              )
                            }
                            onClick={() => handleSendBulkReminders('all_incomplete')}
                            sx={{
                              bgcolor: PALETTE.amber,
                              color: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: '#B45309' },
                            }}
                          >
                            {bulkReminderScope === 'all_incomplete'
                              ? 'Emailing Incomplete…'
                              : 'Email All Incomplete'}
                          </Button>
                          <Button
                            type="button"
                            variant="contained"
                            disabled={bulkReminderScope !== null || draftStageSummary.page3Total === 0}
                            startIcon={
                              bulkReminderScope === 'page3' ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <Send size={15} />
                              )
                            }
                            onClick={() => handleSendBulkReminders('page3')}
                            sx={{
                              bgcolor: PALETTE.forest,
                              color: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: PALETTE.emerald },
                            }}
                          >
                            {bulkReminderScope === 'page3'
                              ? 'Sending Page 3…'
                              : 'Email Page 3 Only'}
                          </Button>
                          <Button
                            type="button"
                            variant="outlined"
                            disabled={bulkReminderScope !== null || draftStageSummary.unremindedWithEmail === 0}
                            startIcon={
                              bulkReminderScope === 'all_unreminded' ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <Mail size={15} />
                              )
                            }
                            onClick={() => handleSendBulkReminders('all_unreminded')}
                            sx={{
                              borderColor: PALETTE.amberBorder,
                              borderWidth: '1.5px',
                              color: '#92400E',
                              bgcolor: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '12px',
                              px: 2,
                              py: 1,
                              '&:hover': { bgcolor: PALETTE.amberGlass, borderColor: PALETTE.amber },
                            }}
                          >
                            {bulkReminderScope === 'all_unreminded'
                              ? 'Sending Unreminded…'
                              : 'Email Unreminded'}
                          </Button>
                        </Stack>
                      </Stack>

                      {bulkReminderFeedback && (
                        <Alert
                          severity={bulkReminderFeedback.type}
                          onClose={() => setBulkReminderFeedback(null)}
                          sx={{ mt: 1.5, borderRadius: '12px' }}
                        >
                          {bulkReminderFeedback.text}
                        </Alert>
                      )}
                    </Box>
                  )}

                  {/* Filter & Search Bar */}
                  <Box
                    sx={{
                      p: 2,
                      mb: 2.5,
                      borderRadius: '16px',
                      bgcolor: 'rgba(248, 250, 252, 0.85)',
                      border: `1.5px solid ${PALETTE.glassBorder}`,
                    }}
                  >
                    <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="Search name, email, school, or prompt..."
                          value={filters.search}
                          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                          slotProps={{
                            input: {
                              sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' },
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Search size={16} color={PALETTE.inkSubtle} />
                                </InputAdornment>
                              ),
                              endAdornment: filters.search ? (
                                <InputAdornment position="end">
                                  <IconButton
                                    aria-label="Clear search"
                                    size="small"
                                    onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                                  >
                                    <X size={14} />
                                  </IconButton>
                                </InputAdornment>
                              ) : undefined,
                            },
                          }}
                        />
                      </Grid>

                      <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="Role Track"
                          value={filters.roleTrack}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              roleTrack: e.target.value as FilterState['roleTrack'],
                            }))
                          }
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                        >
                          <MenuItem value="all">All Tracks</MenuItem>
                          <MenuItem value="student_writer">Student Writer</MenuItem>
                          <MenuItem value="staff_writer">Staff Writer</MenuItem>
                        </TextField>
                      </Grid>

                      <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="Status"
                          value={filters.status}
                          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                        >
                          <MenuItem value="all">All Statuses</MenuItem>
                          {Object.entries(STATUS_META).map(([key, meta]) => (
                            <MenuItem key={key} value={key}>
                              {meta.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>

                      <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="Planned Duration"
                          value={filters.duration}
                          onChange={(e) => setFilters((prev) => ({ ...prev, duration: e.target.value }))}
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                        >
                          <MenuItem value="all">All Durations</MenuItem>
                          {Object.entries(DURATION_LABELS).map(([key, label]) => (
                            <MenuItem key={key} value={key}>
                              {label}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>

                      <Grid size={{ xs: 12, md: 2 }}>
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="School Filter"
                          value={filters.university || 'all'}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              university: e.target.value === 'all' ? '' : e.target.value,
                            }))
                          }
                          slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                        >
                          <MenuItem value="all">All Schools</MenuItem>
                          <MenuItem value="UNILAG">UNILAG</MenuItem>
                          <MenuItem value="LASU">LASU</MenuItem>
                          <MenuItem value="LASUSTECH">LASUSTECH</MenuItem>
                          <MenuItem value="other">Other Campuses</MenuItem>
                          {universityBreakdown
                            .filter(([uni]) => !['UNILAG', 'LASU', 'LASUSTECH'].includes(uni))
                            .map(([uni]) => (
                              <MenuItem key={uni} value={uni}>
                                {uni}
                              </MenuItem>
                            ))}
                        </TextField>
                      </Grid>

                      <Grid size={{ xs: 12 }}>
                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
                        >
                          <FormControlLabel
                            control={
                              <Switch
                                checked={filters.ambassadorOnly}
                                onChange={(e) =>
                                  setFilters((prev) => ({ ...prev, ambassadorOnly: e.target.checked }))
                                }
                                color="success"
                              />
                            }
                            label={
                              <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: PALETTE.ink }}>
                                FoodNerve Society Ambassador Opt-Ins Only
                              </Typography>
                            }
                          />

                          {(filters.roleTrack !== 'all' ||
                            filters.university ||
                            filters.duration !== 'all' ||
                            filters.status !== 'all' ||
                            filters.ambassadorOnly ||
                            filters.search) && (
                            <Button
                              size="small"
                              startIcon={<Filter size={14} />}
                              onClick={() => setFilters(DEFAULT_FILTERS)}
                              sx={{ fontWeight: 700, color: PALETTE.emerald, textTransform: 'none' }}
                            >
                              Reset Filters
                            </Button>
                          )}
                        </Stack>
                      </Grid>
                    </Grid>
                  </Box>

                  {activeTab === 'pipeline' && (
                    <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
                      {(
                        [
                          ['all', `All Completed (${completedBucketCounts.all})`, PALETTE.forest],
                          ['ready_now', `Ready Now ≤7d (${completedBucketCounts.ready_now})`, '#047857'],
                          ['ready_later', `Ready Later (${completedBucketCounts.ready_later})`, '#1D4ED8'],
                          ['invited', `Invited (${completedBucketCounts.invited})`, '#065F46'],
                          ['accepted', `Accepted / On-Site (${completedBucketCounts.accepted})`, '#7C3AED'],
                          ['rejected', `Rejected (${completedBucketCounts.rejected})`, '#B91C1C'],
                          ['withdrawn', `Withdrawn (${completedBucketCounts.withdrawn})`, '#475569'],
                        ] as Array<[ReadinessBucket, string, string]>
                      ).map(([bucket, label, accentColor]) => {
                        const selected = readinessBucket === bucket;
                        return (
                          <Chip
                            key={bucket}
                            label={label}
                            clickable
                            onClick={() => setReadinessBucket(bucket)}
                            sx={{
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              bgcolor: selected ? accentColor : 'rgba(255,255,255,0.92)',
                              color: selected ? '#FFFFFF' : accentColor,
                              border: `1.5px solid ${selected ? accentColor : PALETTE.glassBorderStrong}`,
                              '&:hover': {
                                bgcolor: selected ? accentColor : 'rgba(15, 23, 42, 0.05)',
                              },
                            }}
                          />
                        );
                      })}
                    </Stack>
                  )}

                  {withdrawnDropOffSummary && (
                    <Box
                      sx={{
                        px: 2,
                        py: 1.1,
                        mb: 2,
                        borderRadius: '12px',
                        bgcolor: 'rgba(100, 116, 139, 0.08)',
                        border: '1.5px solid rgba(100, 116, 139, 0.24)',
                      }}
                    >
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
                        {withdrawnDropOffSummary}
                      </Typography>
                    </Box>
                  )}

                  {/* Split Workbench */}
                  {displayedApplications.length === 0 ? (
                    <Box
                      sx={{
                        py: 7,
                        px: 3,
                        textAlign: 'center',
                        borderRadius: '18px',
                        bgcolor: 'rgba(248, 250, 252, 0.7)',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                      }}
                    >
                      <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '1.08rem', color: PALETTE.ink, mb: 0.6 }}>
                        {activeTab === 'incomplete'
                          ? 'No incomplete drafts match these filters'
                          : 'No completed writer applications match these filters'}
                      </Typography>
                      <Typography sx={{ fontSize: '0.88rem', color: PALETTE.inkMuted }}>
                        Reset filters or wait for new activity from foodnerve.com/writers.
                      </Typography>
                    </Box>
                  ) : (
                    <Grid container spacing={2.5} sx={{ alignItems: 'flex-start' }}>
                      {/* Left Queue */}
                      <Grid size={{ xs: 12, lg: 4 }}>
                        <Stack spacing={1.25} sx={{ maxHeight: { lg: '78vh' }, overflowY: { lg: 'auto' }, pr: { lg: 0.5 } }}>
                          {displayedApplications.map((app) => {
                            const isSelected = app.id === selectedId;
                            const optedOut = isApplicantOptedOut(app);
                            const sMeta = STATUS_META[app.status as WriterApplicationStatus] || STATUS_META.new;
                            const draftStage = !app.isCompleted ? classifyDraftDropOff(app) : null;
                            const appAge = computeAgeNumber(app.dateOfBirth);
                            const readyNow = isReadyNowStart(app.availableStartDate, referenceDayMs);
                            const anyPasted = app.personalAntiAiPasted || app.boyStoryPasted;
                            const waOfficeHref = buildOfficeHourWaHref(app);
                            const waSent = waSentIds.has(app.id);
                            return (
                              <Box
                                key={app.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleSelectApplicant(app.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleSelectApplicant(app.id);
                                  }
                                }}
                                sx={{
                                  p: 1.8,
                                  borderRadius: '16px',
                                  cursor: 'pointer',
                                  transition: 'all 160ms ease',
                                  bgcolor: isSelected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.92)',
                                  border: `1.5px solid ${isSelected ? PALETTE.emerald : PALETTE.glassBorder}`,
                                  boxShadow: isSelected
                                    ? '0 6px 20px rgba(5, 150, 105, 0.14)'
                                    : '0 2px 8px rgba(15, 23, 42, 0.03)',
                                  '&:hover': {
                                    borderColor: isSelected ? PALETTE.emerald : PALETTE.emeraldBorder,
                                  },
                                }}
                              >
                                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 0.6 }}>
                                  <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                      sx={{
                                        fontFamily: FONT_DISPLAY,
                                        fontWeight: 700,
                                        fontSize: '0.96rem',
                                        color: PALETTE.ink,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {app.fullName || 'Unnamed Draft'}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.78rem', color: PALETTE.inkMuted }}>
                                      {app.isCompleted
                                        ? `${app.university || '—'} · ${app.academicLevel || '—'}`
                                        : `Stopped on Page ${app.currentPage}/4 · ${app.university || app.email || 'In progress'}`}
                                    </Typography>
                                  </Box>
                                  <Chip
                                    label={sMeta.label}
                                    size="small"
                                    sx={{
                                      height: 22,
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      bgcolor: sMeta.bg,
                                      color: sMeta.color,
                                      border: `1.5px solid ${sMeta.border}`,
                                    }}
                                  />
                                </Stack>

                                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', mt: 1 }}>
                                  {draftStage && (
                                    <Chip
                                      label={draftStage.label}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: STAGE_CHIP_STYLE[draftStage.chipColor].bg,
                                        color: STAGE_CHIP_STYLE[draftStage.chipColor].color,
                                        border: `1px solid ${STAGE_CHIP_STYLE[draftStage.chipColor].border}`,
                                      }}
                                    />
                                  )}
                                  {app.roleTrack && (
                                    <Chip
                                      label={app.roleTrack === 'staff_writer' ? 'Staff' : 'Student'}
                                      size="small"
                                      sx={{ height: 21, fontSize: '0.68rem', fontWeight: 700 }}
                                    />
                                  )}
                                  {app.plannedDuration && (
                                    <Chip
                                      label={DURATION_LABELS[app.plannedDuration] || app.plannedDuration}
                                      size="small"
                                      sx={{ height: 21, fontSize: '0.68rem', fontWeight: 600 }}
                                    />
                                  )}
                                  {app.isCompleted && appAge !== null && (
                                    <Chip
                                      label={`${appAge} yrs`}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: appAge >= 28 ? 'rgba(220, 38, 38, 0.10)' : 'rgba(15, 23, 42, 0.06)',
                                        color: appAge >= 28 ? '#B91C1C' : PALETTE.ink,
                                      }}
                                    />
                                  )}
                                  {app.isCompleted && app.availableStartDate && (
                                    <Chip
                                      label={`Ready ${formatShortStartDate(app.availableStartDate)}`}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: readyNow ? PALETTE.emeraldGlass : 'rgba(37, 99, 235, 0.09)',
                                        color: readyNow ? PALETTE.forest : '#1D4ED8',
                                      }}
                                    />
                                  )}
                                  {app.isCompleted && app.meetingInviteSentAt && (
                                    <Chip
                                      icon={<CheckCircle2 size={11} />}
                                      label="Invited"
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: PALETTE.emeraldGlass,
                                        color: PALETTE.forest,
                                        border: `1px solid ${PALETTE.emeraldBorder}`,
                                      }}
                                    />
                                  )}
                                  {!app.isCompleted && (
                                    <Chip
                                      label={
                                        app.reminderCount > 0
                                          ? `Reminded (${app.reminderCount}×)`
                                          : app.email
                                            ? 'Email saved'
                                            : 'No email yet'
                                      }
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: app.email ? PALETTE.amberGlass : 'rgba(100, 116, 139, 0.12)',
                                        color: app.email ? '#92400E' : PALETTE.inkSubtle,
                                      }}
                                    />
                                  )}
                                  {app.rating ? (
                                    <Chip
                                      icon={<Star size={11} fill={PALETTE.amber} color={PALETTE.amber} />}
                                      label={`${app.rating}/5`}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: PALETTE.amberGlass,
                                        color: '#92400E',
                                      }}
                                    />
                                  ) : null}
                                  {anyPasted && (
                                    <Tooltip title="At least one essay prompt detected paste activity">
                                      <Chip
                                        label="Pasted Flag"
                                        size="small"
                                        sx={{
                                          height: 21,
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          bgcolor: PALETTE.amberGlass,
                                          color: '#B45309',
                                        }}
                                      />
                                    </Tooltip>
                                  )}
                                  {app.interestedAmbassador && (
                                    <Chip
                                      label="Ambassador"
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: PALETTE.emeraldGlass,
                                        color: PALETTE.forest,
                                      }}
                                    />
                                  )}
                                </Stack>
                                {optedOut ? (
                                  <Box sx={{ mt: 1.25, pt: 1, borderTop: `1px solid ${PALETTE.glassBorder}` }}>
                                    {renderOptedOutBadges(app, true)}
                                  </Box>
                                ) : waOfficeHref ? (
                                  <Box sx={{ mt: 1.25, pt: 1, borderTop: `1px solid ${PALETTE.glassBorder}` }}>
                                    <Button
                                      component="a"
                                      href={waOfficeHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      size="small"
                                      fullWidth
                                      variant={waSent ? 'outlined' : 'contained'}
                                      startIcon={waSent ? <CheckCircle2 size={14} /> : <MessageCircle size={14} />}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        markWaSent(app.id);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.stopPropagation();
                                        }
                                      }}
                                      sx={{
                                        ...(waSent
                                          ? {
                                              bgcolor: PALETTE.emeraldGlass,
                                              borderColor: PALETTE.emeraldBorder,
                                              borderWidth: '1.5px',
                                              color: PALETTE.forest,
                                              '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.18)' },
                                            }
                                          : {
                                              bgcolor: PALETTE.emerald,
                                              color: '#FFFFFF',
                                              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.18)',
                                              '&:hover': { bgcolor: PALETTE.forest },
                                            }),
                                        fontFamily: FONT_BODY,
                                        fontWeight: 700,
                                        fontSize: '0.78rem',
                                        textTransform: 'none',
                                        borderRadius: '10px',
                                        py: 0.7,
                                      }}
                                    >
                                      {waSent
                                        ? 'WA Sent ✓ (Tap to resend)'
                                        : app.isCompleted
                                          ? 'WhatsApp 7 PM Call'
                                          : 'WhatsApp Call + Continue Link'}
                                    </Button>
                                  </Box>
                                ) : null}
                              </Box>
                            );
                          })}
                        </Stack>
                      </Grid>

                      {/* Right Detail Panel (Desktop) */}
                      {isDesktop && selectedApplicant && (
                        <Grid size={{ lg: 8 }}>{renderApplicantDetail(selectedApplicant)}</Grid>
                      )}
                    </Grid>
                  )}
                </Box>
              )}

              {/* TAB 2: REFERRALS TRACKER */}
              {activeTab === 'referrals' && (
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                    sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, mb: 2.5 }}
                  >
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      <Chip
                        label={`Total Logged: ${referrals.length}`}
                        size="small"
                        sx={{ fontWeight: 700, bgcolor: 'rgba(15,23,42,0.06)', border: `1.5px solid ${PALETTE.glassBorder}` }}
                      />
                      <Chip
                        label={`Emails Sent: ${referrals.filter((r) => r.inviteStatus === 'email_sent').length}`}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          bgcolor: PALETTE.emeraldGlass,
                          color: PALETTE.forest,
                          border: `1.5px solid ${PALETTE.emeraldBorder}`,
                        }}
                      />
                      <Chip
                        label={`Recorded Only: ${referrals.filter((r) => r.inviteStatus !== 'email_sent').length}`}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          bgcolor: PALETTE.amberGlass,
                          color: '#92400E',
                          border: `1.5px solid ${PALETTE.amberBorder}`,
                        }}
                      />
                    </Stack>

                    <TextField
                      size="small"
                      placeholder="Search friend or referrer..."
                      value={referralSearch}
                      onChange={(e) => setReferralSearch(e.target.value)}
                      sx={{ minWidth: { sm: 260 } }}
                      slotProps={{
                        input: {
                          sx: { borderRadius: '12px', fontSize: '16px' },
                          startAdornment: (
                            <InputAdornment position="start">
                              <Search size={15} color={PALETTE.inkSubtle} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Stack>

                  {filteredReferrals.length === 0 ? (
                    <Box
                      sx={{
                        py: 6,
                        textAlign: 'center',
                        borderRadius: '16px',
                        bgcolor: 'rgba(248, 250, 252, 0.7)',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                      }}
                    >
                      <Typography sx={{ color: PALETTE.inkMuted, fontWeight: 600 }}>
                        No friend referrals recorded yet.
                      </Typography>
                    </Box>
                  ) : (
                    <TableContainer
                      sx={{
                        borderRadius: '16px',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                        bgcolor: '#FFFFFF',
                      }}
                    >
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ bgcolor: 'rgba(6, 78, 59, 0.04)' }}>
                            {['Friend Name', 'WhatsApp', 'Email', 'Referred By', 'Invite Status', 'Timestamp'].map((col) => (
                              <TableCell
                                key={col}
                                sx={{
                                  fontFamily: FONT_BODY,
                                  fontWeight: 800,
                                  fontSize: '0.76rem',
                                  color: PALETTE.inkMuted,
                                  py: 1.5,
                                }}
                              >
                                {col}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredReferrals.map((ref) => {
                            const emailSent = ref.inviteStatus === 'email_sent';
                            const hasWa = Boolean(ref.friendWhatsapp && formatWhatsappWaMe(ref.friendWhatsapp));
                            return (
                              <TableRow key={ref.id} hover>
                                <TableCell sx={{ fontWeight: 700, color: PALETTE.ink }}>{ref.friendName}</TableCell>
                                <TableCell>
                                  {hasWa ? (
                                    <Button
                                      component="a"
                                      href={buildReferralPingLink(ref)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      size="small"
                                      startIcon={<MessageCircle size={13} />}
                                      sx={{
                                        borderRadius: '9px',
                                        bgcolor: PALETTE.emeraldGlass,
                                        color: PALETTE.forest,
                                        border: `1.5px solid ${PALETTE.emeraldBorder}`,
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        textTransform: 'none',
                                        px: 1.2,
                                      }}
                                    >
                                      {ref.friendWhatsapp}
                                    </Button>
                                  ) : (
                                    <Typography sx={{ fontSize: '0.8rem', color: PALETTE.inkSubtle }}>—</Typography>
                                  )}
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.82rem', color: PALETTE.ink }}>
                                  {ref.friendEmail || '—'}
                                </TableCell>
                                <TableCell>
                                  <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: PALETTE.ink }}>
                                    {ref.referrerName}
                                  </Typography>
                                  {ref.referrerEmail && (
                                    <Typography sx={{ fontSize: '0.73rem', color: PALETTE.inkSubtle }}>
                                      {ref.referrerEmail}
                                    </Typography>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    icon={emailSent ? <Check size={12} /> : <Clock size={12} />}
                                    label={emailSent ? 'email_sent' : ref.inviteStatus || 'recorded'}
                                    size="small"
                                    sx={{
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      bgcolor: emailSent ? PALETTE.emeraldGlass : 'rgba(100, 116, 139, 0.10)',
                                      color: emailSent ? PALETTE.forest : PALETTE.inkMuted,
                                      border: `1.5px solid ${emailSent ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                                    }}
                                  />
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.78rem', color: PALETTE.inkMuted, whiteSpace: 'nowrap' }}>
                                  {formatDateTime(ref.emailSentAt || ref.createdAt)}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              )}
            </Paper>
          </Stack>
        )}
      </Container>

      {/* Mobile / Tablet Slide-over Detail Drawer */}
      <Drawer
        anchor="right"
        open={!isDesktop && mobileDrawerOpen && Boolean(selectedApplicant)}
        onClose={() => setMobileDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 560 },
              p: { xs: 2, sm: 3 },
              bgcolor: PALETTE.ground,
            },
          },
        }}
      >
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.1rem', color: PALETTE.ink }}>
            Applicant Review
          </Typography>
          <IconButton aria-label="Close applicant detail" onClick={() => setMobileDrawerOpen(false)}>
            <X size={20} />
          </IconButton>
        </Stack>
        {selectedApplicant && renderApplicantDetail(selectedApplicant)}
      </Drawer>

      {/* Sample Email & WhatsApp Preview Modal */}
      <Dialog
        open={samplePreviewOpen}
        onClose={() => setSamplePreviewOpen(false)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '20px',
              bgcolor: '#F8FAFC',
            },
          },
        }}
      >
        <DialogTitle sx={{ pb: 1, fontFamily: FONT_DISPLAY, fontWeight: 800, color: PALETTE.ink }}>
          Sample Email &amp; Warm WhatsApp Preview
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 1.5 }}>
          <Tabs
            value={samplePreviewTab}
            onChange={(_, val) => setSamplePreviewTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              mb: 2,
              borderBottom: `1px solid ${PALETTE.glassBorder}`,
              '& .MuiTab-root': {
                textTransform: 'none',
                fontFamily: FONT_BODY,
                fontWeight: 700,
                fontSize: '0.82rem',
              },
            }}
          >
            <Tab value="office_hour" label={`${nextOfficeHourSession.shortDateLabel} 7 PM: Live Call Q&A`} />
            <Tab value="completed_correction" label="Completed: Today 6 PM Correction" />
            <Tab value="incomplete_correction" label="Incomplete: Before 6 PM Correction" />
            <Tab value="completed_standard" label="Completed: Standard Invite" />
            <Tab value="completed_ai" label="Completed: Custom / AI-Note" />
          </Tabs>

          <Box
            sx={{
              px: 1.75,
              py: 1.25,
              mb: 1.75,
              borderRadius: '12px',
              bgcolor: '#FFFFFF',
              border: `1.5px solid ${PALETTE.glassBorder}`,
            }}
          >
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: PALETTE.inkSubtle, textTransform: 'uppercase' }}>
              Email Subject
            </Typography>
            <Typography sx={{ fontSize: '0.92rem', fontWeight: 700, color: PALETTE.ink }}>
              {samplePreviewContent.subject}
            </Typography>
          </Box>

          <Box
            component="iframe"
            title="Email Sample Preview"
            srcDoc={samplePreviewContent.html}
            sx={{
              width: '100%',
              height: 470,
              borderRadius: '14px',
              border: `1.5px solid ${PALETTE.glassBorderStrong}`,
              bgcolor: '#F6F4EF',
              mb: 2,
            }}
          />

          <Box
            sx={{
              p: 2,
              borderRadius: '14px',
              bgcolor: '#FFFFFF',
              border: `1.5px solid ${PALETTE.emeraldBorder}`,
            }}
          >
            <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: PALETTE.forest, mb: 0.75, textTransform: 'uppercase' }}>
              Matching Warm WhatsApp Message
            </Typography>
            <Typography sx={{ fontSize: '0.86rem', color: PALETTE.ink, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {samplePreviewContent.whatsapp}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button
            type="button"
            variant="contained"
            onClick={() => setSamplePreviewOpen(false)}
            sx={{
              bgcolor: PALETTE.forest,
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '10px',
              '&:hover': { bgcolor: PALETTE.emerald },
            }}
          >
            Close Preview
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
