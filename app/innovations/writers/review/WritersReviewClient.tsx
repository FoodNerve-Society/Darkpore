'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Checkbox,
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
  Menu,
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
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Award,
  Bell,
  BellOff,
  BellRing,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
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
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  archiveProspectAdmin,
  archiveWriterDraftAdmin,
  clearWriterWhatsAppOfficeHourSession,
  getWriterApplicationsAdmin,
  getWriterCallAttendancesAdmin,
  getWriterProspectsAdmin,
  markProspectWhatsAppSentAdmin,
  markWriterJoinedCallAdmin,
  markWriterMeetingInvited,
  markWriterNotMovingForwardAdmin,
  markWriterWhatsAppOfficeHourSent,
  sendBatchProspectApplyInvites,
  sendUnifiedNextCallEmails,
  sendWriterDraftReminderEmail,
  sendWriterMeetingInviteEmail,
  sendWriterRejectionEmail,
  unarchiveProspectAdmin,
  unarchiveWriterDraftAdmin,
  updateWriterApplicationReview,
  type WriterAdminStats,
  type WriterApplicationRecord,
  type WriterApplicationStatus,
  type WriterCallAttendanceRecord,
  type WriterConfirmedPerks,
  type WriterProspectRecord,
  type WriterProspectStats,
  type WriterProspectStatus,
  type WriterReferralRecord,
} from '@/lib/actions/writers';
import {
  buildCompletedMeetingInviteCopy,
  buildOfficeHourEmail,
  buildOfficeHourWhatsApp,
  buildOverqualifiedRejectionCopy,
  buildProspectApplyInviteEmail,
  buildProspectApplyWhatsApp,
  classifyDraftDropOff,
  computeExactAgeFromDob,
  formatProspectDecimalAge,
  getNextOfficeHourSession,
  isLagosOgunUniversity,
  matchesOfficeHourFilter,
  OFFICE_HOUR_MEET_LINK,
  parseWithdrawReason,
  PAST_LEAD_APPLY_URL,
  renderMeetingInviteHtml,
  WRITER_ARCHIVE_REASON_OPTIONS,
  WRITER_CALL_CHECKIN_URL,
  WRITER_MAX_AGE,
  WRITER_MIN_AGE,
  type CompletedInviteMode,
  type DraftStageInfo,
  type OfficeHourGenderFilter,
} from '@/lib/writers/draftStages';
import {
  inviteContributorFromWritersAdmin,
  markContributorInviteWaSentAdmin,
} from '@/lib/actions/contributorOnboarding';
import {
  WORK_MODE_OPTIONS,
  PAYOUT_MODE_OPTIONS,
  STATUS_META as CONTRIBUTOR_STATUS_META,
  buildContributorInviteUrl,
  buildContributorInviteWhatsAppUrl,
  type ContributorWorkMode,
  type ContributorPayoutMode,
  type ContributorOnboardingSummary,
} from '@/lib/contributors/contributorConstants';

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
  joined_call: {
    label: 'Joined Call',
    bg: 'rgba(13, 148, 136, 0.14)',
    color: '#0F766E',
    border: 'rgba(13, 148, 136, 0.38)',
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
  archived: {
    label: 'Archived',
    bg: 'rgba(100, 116, 139, 0.14)',
    color: '#475569',
    border: 'rgba(100, 116, 139, 0.34)',
  },
};

const PROSPECT_STATUS_META: Record<
  WriterProspectStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  pending: {
    label: 'Not Sent',
    bg: 'rgba(59, 130, 246, 0.10)',
    color: '#1D4ED8',
    border: 'rgba(59, 130, 246, 0.28)',
  },
  invited: {
    label: 'Invite Sent',
    bg: 'rgba(217, 119, 6, 0.12)',
    color: '#92400E',
    border: 'rgba(217, 119, 6, 0.34)',
  },
  applied: {
    label: 'Already Applied',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#047857',
    border: 'rgba(16, 185, 129, 0.38)',
  },
  archived: {
    label: 'Archived',
    bg: 'rgba(100, 116, 139, 0.14)',
    color: '#475569',
    border: 'rgba(100, 116, 139, 0.34)',
  },
  opted_out: {
    label: 'Opted Out',
    bg: 'rgba(220, 38, 38, 0.09)',
    color: '#B91C1C',
    border: 'rgba(220, 38, 38, 0.30)',
  },
};

const PROSPECT_SOURCE_LABELS: Record<string, string> = {
  creative_team: 'Creative Team',
  research_team: 'Research Team',
  research_team_1: 'Research Team 1',
};

function isProspectReadyYes(value: string | null | undefined): boolean {
  return /^yes/i.test((value || '').trim());
}

function isProspectAllThreeReady(prospect: WriterProspectRecord): boolean {
  return (
    isProspectReadyYes(prospect.relocateReady) &&
    isProspectReadyYes(prospect.flatmateReady) &&
    isProspectReadyYes(prospect.computerReady)
  );
}

function isProspectSelectable(prospect: WriterProspectRecord): boolean {
  return (
    prospect.status !== 'applied' &&
    prospect.status !== 'archived' &&
    prospect.status !== 'opted_out' &&
    !prospect.emailOptOutAt
  );
}

function isProspectMessaged(prospect: WriterProspectRecord): boolean {
  return Boolean(
    prospect.inviteSentAt ||
      prospect.inviteCount > 0 ||
      prospect.waSentAt ||
      prospect.status === 'invited' ||
      prospect.status === 'applied' ||
      prospect.linkedAppState !== 'none'
  );
}

const DURATION_LABELS: Record<string, string> = {
  '1_week': '1 Week',
  '2_weeks': '2 Weeks',
  '3_weeks': '3 Weeks',
  '4_weeks': '4 Weeks',
  '4_plus_weeks': '4+ Weeks / Staff',
};

const CONTRIBUTOR_SHORT_LABELS: Record<ContributorOnboardingSummary['status'], string> = {
  invited: 'Invited',
  in_progress: 'In Progress',
  submitted: 'Submitted',
  changes_requested: 'Fix Requested',
  verified: 'Verified',
};

function getContributorChipMeta(onboarding: ContributorOnboardingSummary | null): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  if (!onboarding) {
    return {
      label: 'Not Invited',
      color: '#475569',
      bg: 'rgba(100, 116, 139, 0.09)',
      border: 'rgba(100, 116, 139, 0.28)',
    };
  }
  const meta = CONTRIBUTOR_STATUS_META[onboarding.status];
  const shortStatus = CONTRIBUTOR_SHORT_LABELS[onboarding.status] || meta.shortLabel;
  const modeTag = onboarding.workMode === 'on_site' ? 'On-Site' : 'Remote';
  return {
    label: `${shortStatus} · ${modeTag}`,
    color: meta.hex,
    bg: meta.bgHex,
    border: `${meta.hex}45`,
  };
}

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
  return computeExactAgeFromDob(dob);
}

function computeAgeLabel(dob: string): string | null {
  const age = computeAgeNumber(dob);
  return age !== null ? `${age} yrs` : null;
}

type ReviewTabValue = 'pipeline' | 'incomplete' | 'referrals' | 'prospects' | 'attendance';

type ReadinessBucket =
  | 'all'
  | 'ready_now'
  | 'ready_later'
  | 'joined_call'
  | 'invited'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'archived';

function isApplicantOptedOut(
  app: Pick<WriterApplicationRecord, 'status' | 'emailOptOutAt'>
): boolean {
  return app.status === 'withdrawn' || Boolean(app.emailOptOutAt);
}

function isApplicantArchived(
  app: Pick<WriterApplicationRecord, 'status'>
): boolean {
  return app.status === 'archived';
}

function appHasEmailSent(
  app: Pick<WriterApplicationRecord, 'isCompleted' | 'meetingInviteSentAt' | 'reminderSentAt' | 'reminderCount'>
): boolean {
  return app.isCompleted
    ? Boolean(app.meetingInviteSentAt)
    : app.reminderCount > 0 || Boolean(app.reminderSentAt);
}

const UNIFIED_CLIENT_SUPPRESSED_STATUSES = new Set([
  'archived',
  'joined_call',
  'withdrawn',
  'rejected',
  'on_site',
  'retained',
]);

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

  const [unlockedPasscode, setUnlockedPasscode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [applications, setApplications] = useState<WriterApplicationRecord[]>([]);
  const [referrals, setReferrals] = useState<WriterReferralRecord[]>([]);
  const [stats, setStats] = useState<WriterAdminStats | null>(null);

  const [prospects, setProspects] = useState<WriterProspectRecord[]>([]);
  const [prospectStats, setProspectStats] = useState<WriterProspectStats | null>(null);
  const [prospectsLoading, setProspectsLoading] = useState(false);
  const [prospectSearch, setProspectSearch] = useState('');
  const [prospectSourceFilter, setProspectSourceFilter] = useState<
    'all' | 'creative_team' | 'research_team' | 'research_team_1'
  >('all');
  const [prospectAll3ReadyOnly, setProspectAll3ReadyOnly] = useState(false);
  const [prospectNotInvitedOnly, setProspectNotInvitedOnly] = useState(false);
  const [prospectShowArchived, setProspectShowArchived] = useState(false);
  const [selectedProspectIds, setSelectedProspectIds] = useState<Set<string>>(() => new Set());
  const [sendingProspectBatch, setSendingProspectBatch] = useState(false);
  const [prospectActionId, setProspectActionId] = useState<string | null>(null);
  const [prospectFeedback, setProspectFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const [attendances, setAttendances] = useState<WriterCallAttendanceRecord[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<
    Array<{ sessionKey: string; sessionLabel: string; count: number }>
  >([]);
  const [attendancesLoading, setAttendancesLoading] = useState(false);
  const [attendanceSessionFilter, setAttendanceSessionFilter] = useState<string>('all');
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [copiedCheckInLink, setCopiedCheckInLink] = useState(false);

  const [activeTab, setActiveTab] = useState<ReviewTabValue>('pipeline');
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

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  // Per-applicant review draft state
  const [draftStatus, setDraftStatus] = useState<WriterApplicationStatus>('new');
  const [draftRating, setDraftRating] = useState<number | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [archivingNotMovingForward, setArchivingNotMovingForward] = useState(false);
  const [archivingAppId, setArchivingAppId] = useState<string | null>(null);
  const [markingJoinedCallId, setMarkingJoinedCallId] = useState<string | null>(null);
  const [archiveMenuAnchor, setArchiveMenuAnchor] = useState<HTMLElement | null>(null);
  const [archiveMenuApp, setArchiveMenuApp] = useState<WriterApplicationRecord | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showWithdrawnDrafts, setShowWithdrawnDrafts] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [sendingReminderId, setSendingReminderId] = useState<string | null>(null);
  const [reminderFeedback, setReminderFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [inviteMode, setInviteMode] = useState<CompletedInviteMode>('standard');
  const [inviteSubject, setInviteSubject] = useState('');
  const [inviteBody, setInviteBody] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [stampingInvite, setStampingInvite] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [samplePreviewOpen, setSamplePreviewOpen] = useState(false);
  const [inspectProspectId, setInspectProspectId] = useState<string | null>(null);
  const [samplePreviewTab, setSamplePreviewTab] = useState<
    'office_hour' | 'prospect_apply' | 'completed_standard' | 'completed_ai'
  >('office_hour');
  const nextOfficeHourSession = useMemo(() => getNextOfficeHourSession(), []);
  const [officeHourLink, setOfficeHourLink] = useState(OFFICE_HOUR_MEET_LINK);
  const [officeHourTime, setOfficeHourTime] = useState(() => getNextOfficeHourSession().timeLabel);
  const [officeHourGender, setOfficeHourGender] = useState<OfficeHourGenderFilter>('all');
  const [officeHourLagosOnly, setOfficeHourLagosOnly] = useState(true);
  const [officeHourAdults18to30Only, setOfficeHourAdults18to30Only] = useState(true);
  const [uninvitedCompletedOnly, setUninvitedCompletedOnly] = useState(true);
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
      const msg = buildOfficeHourWhatsApp(app, app.resumeUrl || PAST_LEAD_APPLY_URL, {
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
  const [proofPreviewFailed, setProofPreviewFailed] = useState<Record<string, boolean>>({});

  // Contributor Account & Onboarding Invite modal state
  const [contribModalOpen, setContribModalOpen] = useState(false);
  const [contribTargetApp, setContribTargetApp] = useState<WriterApplicationRecord | null>(null);
  const [contribFullName, setContribFullName] = useState('');
  const [contribEmail, setContribEmail] = useState('');
  const [contribPhone, setContribPhone] = useState('');
  const [contribWorkMode, setContribWorkMode] = useState<ContributorWorkMode>('remote');
  const [contribPayoutMode, setContribPayoutMode] = useState<ContributorPayoutMode>('per_deliverable');
  const [contribRateNote, setContribRateNote] = useState('');
  const [contribRateNoteCustom, setContribRateNoteCustom] = useState(false);
  const [contribSaving, setContribSaving] = useState(false);
  const [contribSavedOnboardingId, setContribSavedOnboardingId] = useState<string | null>(null);
  const [contribInviteUrl, setContribInviteUrl] = useState('');
  const [contribWaUrl, setContribWaUrl] = useState('');
  const [contribCopied, setContribCopied] = useState(false);
  const [contribEmailSentAt, setContribEmailSentAt] = useState<string | null>(null);
  const [contribWaSentAt, setContribWaSentAt] = useState<string | null>(null);
  const [contribFeedback, setContribFeedback] = useState<{
    type: 'success' | 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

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
          meetingLink: officeHourLink,
          meetingTime: officeHourTime,
          mode: defaultMode,
        });
        setInviteMode(defaultMode);
        setInviteSubject(copy.subject);
        setInviteBody(copy.bodyText);
      }
    },
    [officeHourLink, officeHourTime]
  );

  const fetchProspectsData = useCallback(async (code: string) => {
    setProspectsLoading(true);
    const res = await getWriterProspectsAdmin(code);
    setProspectsLoading(false);
    if (!res.authorized) {
      setProspectFeedback({
        type: 'error',
        text: ('error' in res ? res.error : undefined) || 'Failed to load past leads.',
      });
      return false;
    }
    setProspects(res.prospects);
    setProspectStats(res.stats);
    return true;
  }, []);

  const fetchAttendancesData = useCallback(async (code: string) => {
    setAttendancesLoading(true);
    const res = await getWriterCallAttendancesAdmin(code);
    setAttendancesLoading(false);
    if (!res.authorized) return false;
    setAttendances(res.attendances);
    setAttendanceSessions(res.sessions);
    return true;
  }, []);

  const inspectProspect = useMemo(
    () => prospects.find((p) => p.id === inspectProspectId) ?? null,
    [prospects, inspectProspectId]
  );

  const prospectMatchSets = useMemo(() => {
    const appIds = new Set<string>();
    const emails = new Set<string>();
    for (const p of prospects) {
      if (p.linkedApplicationId) appIds.add(p.linkedApplicationId);
      const e = (p.email || '').trim().toLowerCase();
      if (e) emails.add(e);
    }
    return { appIds, emails };
  }, [prospects]);

  const attendanceMatchSets = useMemo(() => {
    const appIds = new Set<string>();
    const prospectIds = new Set<string>();
    const emails = new Set<string>();
    for (const a of attendances) {
      if (a.linkedApplicationId) appIds.add(a.linkedApplicationId);
      if (a.linkedProspectId) prospectIds.add(a.linkedProspectId);
      const e = (a.email || '').trim().toLowerCase();
      if (e) emails.add(e);
    }
    return { appIds, prospectIds, emails };
  }, [attendances]);

  const handleCopyCheckInLink = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(WRITER_CALL_CHECKIN_URL).then(() => {
        setCopiedCheckInLink(true);
        window.setTimeout(() => setCopiedCheckInLink(false), 2400);
      });
    }
  }, []);

  const handleJumpToApplication = useCallback(
    (appId: string, isCompleted: boolean) => {
      setSelectedId(appId);
      setInspectProspectId(null);
      setActiveTab(isCompleted ? 'pipeline' : 'incomplete');
      if (!isDesktop) {
        setMobileDrawerOpen(true);
      }
    },
    [isDesktop]
  );

  const fetchAdminData = useCallback(
    async (
      code: string,
      activeFilters: FilterState,
      isInitialUnlock = false,
      tab: ReviewTabValue = activeTab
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

      if (isInitialUnlock || tab === 'prospects') {
        void fetchProspectsData(code);
      }
      if (isInitialUnlock || tab === 'attendance') {
        void fetchAttendancesData(code);
      }

      const currentId = selectedIdRef.current;
      const nextApp =
        res.applications.find((a) => a.id === currentId) ?? res.applications[0] ?? null;
      const nextId = nextApp?.id ?? null;
      selectedIdRef.current = nextId;
      setSelectedId(nextId);
      syncDraftControls(nextApp);
      return true;
    },
    [reviewerName, activeTab, syncDraftControls, fetchProspectsData, fetchAttendancesData]
  );

  const openContributorInviteModal = useCallback((app: WriterApplicationRecord | null) => {
    setContribFeedback(null);
    setContribCopied(false);
    setContribTargetApp(app);

    if (app) {
      const existing = app.contributorOnboarding;
      const workMode: ContributorWorkMode = existing?.workMode ?? 'remote';
      const payoutMode: ContributorPayoutMode = existing?.payoutMode ?? 'per_deliverable';
      const rateNote = existing?.payoutRateNote ?? '';

      setContribFullName(app.fullName || '');
      setContribEmail(app.email || '');
      setContribPhone(app.whatsappPhone || '');
      setContribWorkMode(workMode);
      setContribPayoutMode(payoutMode);
      setContribRateNote(rateNote);
      setContribRateNoteCustom(Boolean(rateNote));

      if (existing) {
        const url = buildContributorInviteUrl(existing.inviteToken, existing.email);
        const wa = buildContributorInviteWhatsAppUrl({
          whatsappPhone: app.whatsappPhone || '',
          fullName: app.fullName || '',
          inviteUrl: url,
          workMode,
          payoutMode,
          payoutRateNote: rateNote || null,
        });
        setContribSavedOnboardingId(existing.id);
        setContribInviteUrl(url);
        setContribWaUrl(wa);
        setContribEmailSentAt(existing.inviteEmailSentAt);
        setContribWaSentAt(existing.inviteWaSentAt);
      } else {
        setContribSavedOnboardingId(null);
        setContribInviteUrl('');
        setContribWaUrl('');
        setContribEmailSentAt(null);
        setContribWaSentAt(null);
      }
    } else {
      setContribFullName('');
      setContribEmail('');
      setContribPhone('');
      setContribWorkMode('remote');
      setContribPayoutMode('per_deliverable');
      setContribRateNote('');
      setContribRateNoteCustom(false);
      setContribSavedOnboardingId(null);
      setContribInviteUrl('');
      setContribWaUrl('');
      setContribEmailSentAt(null);
      setContribWaSentAt(null);
    }

    setContribModalOpen(true);
  }, []);

  const handleContribWorkModeChange = useCallback(
    (nextMode: ContributorWorkMode) => {
      setContribWorkMode(nextMode);
      if (nextMode === 'on_site' && contribPayoutMode === 'weekly_stipend' && !contribRateNoteCustom) {
        setContribRateNote('₦25,000/week');
      }
    },
    [contribPayoutMode, contribRateNoteCustom]
  );

  const handleContribPayoutModeChange = useCallback(
    (nextPay: ContributorPayoutMode) => {
      setContribPayoutMode(nextPay);
      if (contribWorkMode === 'on_site' && nextPay === 'weekly_stipend' && !contribRateNoteCustom) {
        setContribRateNote('₦25,000/week');
      } else if (nextPay === 'volunteer' && !contribRateNoteCustom) {
        setContribRateNote('');
      }
    },
    [contribWorkMode, contribRateNoteCustom]
  );

  const handleSaveContributorInvite = useCallback(
    async (sendEmail: boolean) => {
      if (!unlockedPasscode) return;
      const cleanName = contribFullName.trim();
      const cleanEmail = contribEmail.trim().toLowerCase();
      const cleanPhone = contribPhone.trim();

      if (!contribTargetApp && !cleanName) {
        setContribFeedback({ type: 'error', text: 'Please enter their full name.' });
        return;
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setContribFeedback({ type: 'error', text: 'Please enter a valid email address.' });
        return;
      }

      setContribSaving(true);
      setContribFeedback(null);
      setContribCopied(false);

      const res = await inviteContributorFromWritersAdmin({
        passcode: unlockedPasscode,
        writerApplicationId: contribTargetApp?.id ?? null,
        fullName: cleanName,
        email: cleanEmail,
        whatsappPhone: cleanPhone,
        workMode: contribWorkMode,
        payoutMode: contribPayoutMode,
        payoutRateNote: contribRateNote.trim() || null,
        sendEmail,
      });

      setContribSaving(false);

      if (!res.success || !res.record) {
        setContribFeedback({
          type: 'error',
          text: res.error || 'Could not save the contributor invite. Please try again.',
        });
        return;
      }

      setContribSavedOnboardingId(res.record.id);
      setContribInviteUrl(res.inviteUrl || '');
      setContribWaUrl(res.whatsappUrl || '');
      setContribEmailSentAt(res.record.inviteEmailSentAt);
      setContribWaSentAt(res.record.inviteWaSentAt);

      if (sendEmail && res.emailSent) {
        setContribFeedback({
          type: 'success',
          text: 'Invite saved and email sent. You can also copy the link or send it on WhatsApp below.',
        });
      } else if (sendEmail && !res.emailSent) {
        setContribFeedback({
          type: 'warning',
          text: `Invite link saved, but email could not be sent right now (${res.emailError || 'email is not set up'}). Copy the link or send it on WhatsApp below.`,
        });
      } else {
        setContribFeedback({
          type: 'info',
          text: 'Invite link saved with no email sent. Copy the link below or open WhatsApp to share it.',
        });
      }

      void fetchAdminData(unlockedPasscode, filtersRef.current, false, activeTabRef.current);
    },
    [
      unlockedPasscode,
      contribFullName,
      contribEmail,
      contribPhone,
      contribTargetApp,
      contribWorkMode,
      contribPayoutMode,
      contribRateNote,
      fetchAdminData,
    ]
  );

  const handleCopyContributorLink = useCallback(async () => {
    if (!contribInviteUrl) return;
    try {
      await navigator.clipboard.writeText(contribInviteUrl);
      setContribCopied(true);
      window.setTimeout(() => setContribCopied(false), 2400);
    } catch {
      setContribFeedback({
        type: 'warning',
        text: 'Could not copy automatically. Please copy the link from the box.',
      });
    }
  }, [contribInviteUrl]);

  const handleOpenContributorWhatsApp = useCallback(async () => {
    if (!contribWaUrl) return;
    window.open(contribWaUrl, '_blank', 'noopener,noreferrer');
    if (!unlockedPasscode || !contribSavedOnboardingId) return;
    const res = await markContributorInviteWaSentAdmin(unlockedPasscode, contribSavedOnboardingId);
    if (res.success && res.record) {
      setContribWaSentAt(res.record.inviteWaSentAt);
      void fetchAdminData(unlockedPasscode, filtersRef.current, false, activeTabRef.current);
    }
  }, [contribWaUrl, unlockedPasscode, contribSavedOnboardingId, fetchAdminData]);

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
      if (activeTab === 'prospects') {
        void fetchProspectsData(unlockedPasscode);
      } else if (activeTab === 'attendance') {
        void fetchAttendancesData(unlockedPasscode);
      } else {
        void fetchAdminData(unlockedPasscode, filters, false, activeTab);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [unlockedPasscode, filters, activeTab, fetchAdminData, fetchProspectsData, fetchAttendancesData]);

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

  const handleArchiveDraft = async (app: WriterApplicationRecord, reason: string) => {
    if (!unlockedPasscode) return;
    setArchiveMenuAnchor(null);
    setArchiveMenuApp(null);
    setArchivingAppId(app.id);
    setSaveFeedback(null);

    const res = await archiveWriterDraftAdmin(unlockedPasscode, app.id, reason);
    setArchivingAppId(null);

    if (!res.success) {
      setOfficeHourFeedback({
        type: 'error',
        text: res.error || 'Failed to archive application.',
      });
      return;
    }

    const archivedAt = res.archivedAt || new Date().toISOString();
    const archiveReason = res.archiveReason || reason;
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              status: 'archived',
              archivedAt,
              archiveReason,
              updatedAt: archivedAt,
            }
          : item
      )
    );
    if (selectedIdRef.current === app.id) {
      setDraftStatus('archived');
      setSaveFeedback({
        type: 'success',
        text: `Archived (${archiveReason}) — removed from outreach.`,
      });
    } else {
      setOfficeHourFeedback({
        type: 'info',
        text: `Archived ${app.fullName || 'draft'} (${archiveReason}). Toggle "Show Archived" anytime to restore.`,
      });
    }
    void fetchAdminData(unlockedPasscode, filters, false, activeTab);
  };

  const handleUnarchiveDraft = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setArchivingAppId(app.id);
    setSaveFeedback(null);

    const res = await unarchiveWriterDraftAdmin(unlockedPasscode, app.id);
    setArchivingAppId(null);

    if (!res.success) {
      setOfficeHourFeedback({
        type: 'error',
        text: res.error || 'Failed to restore archived application.',
      });
      return;
    }

    const restoredStatus: WriterApplicationStatus =
      (res.status as WriterApplicationStatus) || (app.isCompleted ? 'new' : 'draft');
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              status: restoredStatus,
              archivedAt: null,
              archiveReason: null,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
    if (selectedIdRef.current === app.id) {
      setDraftStatus(restoredStatus);
      setSaveFeedback({
        type: 'success',
        text: `Restored to ${STATUS_META[restoredStatus].label}.`,
      });
    }
    void fetchAdminData(unlockedPasscode, filters, false, activeTab);
  };

  const handleMarkJoinedCall = async (app: WriterApplicationRecord) => {
    if (!unlockedPasscode) return;
    setMarkingJoinedCallId(app.id);
    setSaveFeedback(null);

    const res = await markWriterJoinedCallAdmin(unlockedPasscode, app.id);
    setMarkingJoinedCallId(null);

    if (!res.success) {
      setSaveFeedback({
        type: 'error',
        text: res.error || 'Failed to mark Joined Call.',
      });
      return;
    }

    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
              ...item,
              status: 'joined_call',
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
    if (selectedIdRef.current === app.id) {
      setDraftStatus('joined_call');
      setSaveFeedback({
        type: 'success',
        text: 'Marked as Joined Call — excluded from uninvited call blasts.',
      });
    }
    void fetchAdminData(unlockedPasscode, filters, false, activeTab);
  };

  const openArchiveMenu = (event: React.MouseEvent<HTMLElement>, app: WriterApplicationRecord) => {
    event.stopPropagation();
    setArchiveMenuAnchor(event.currentTarget);
    setArchiveMenuApp(app);
  };

  const closeArchiveMenu = () => {
    setArchiveMenuAnchor(null);
    setArchiveMenuApp(null);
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
    };
    if (activeTab !== 'incomplete') return counts;
    for (const app of applications) {
      if (isApplicantOptedOut(app) || isApplicantArchived(app)) continue;
      const info = classifyDraftDropOff(app);
      counts[info.stage] += 1;
    }
    return counts;
  }, [applications, activeTab]);

  const completedBucketCounts = useMemo(() => {
    const counts = {
      all: 0,
      ready_now: 0,
      ready_later: 0,
      joined_call: 0,
      invited: 0,
      accepted: 0,
      rejected: 0,
      withdrawn: 0,
      archived: 0,
    };
    if (activeTab !== 'pipeline') return counts;
    for (const app of applications) {
      if (!app.isCompleted) continue;
      if (isApplicantArchived(app)) {
        counts.archived += 1;
        continue;
      }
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
      if (app.status === 'joined_call') {
        counts.joined_call += 1;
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

  const archivedInTabCount = useMemo(
    () =>
      applications.filter((a) =>
        activeTab === 'incomplete'
          ? !a.isCompleted && isApplicantArchived(a)
          : a.isCompleted && isApplicantArchived(a)
      ).length,
    [applications, activeTab]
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
    const statusExplicitlyArchived = filters.status === 'archived';
    const statusExplicitlyWithdrawn = filters.status === 'withdrawn';

    if (activeTab === 'incomplete') {
      if (!showWithdrawnDrafts && !statusExplicitlyWithdrawn) {
        base = base.filter((a) => !isApplicantOptedOut(a));
      }
      if (!showArchived && !statusExplicitlyArchived) {
        base = base.filter((a) => !isApplicantArchived(a));
      }
    }

    if (activeTab === 'pipeline') {
      if (readinessBucket === 'all') {
        if (!showArchived && !statusExplicitlyArchived) {
          base = base.filter((a) => !isApplicantArchived(a));
        }
      } else {
        const sortByStartAsc = (list: WriterApplicationRecord[]) =>
          [...list].sort((a, b) => (a.availableStartDate || '9999').localeCompare(b.availableStartDate || '9999'));

        switch (readinessBucket) {
          case 'ready_now':
            base = sortByStartAsc(
              applications.filter(
                (a) =>
                  a.status !== 'rejected' &&
                  !isApplicantArchived(a) &&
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
                  !isApplicantArchived(a) &&
                  !isApplicantOptedOut(a) &&
                  !isReadyNowStart(a.availableStartDate, referenceDayMs)
              )
            );
            break;
          case 'joined_call':
            base = applications.filter((a) => a.status === 'joined_call');
            break;
          case 'invited':
            base = applications.filter(
              (a) => !isApplicantArchived(a) && (a.status === 'invited' || Boolean(appHasEmailSent(a)))
            );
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
          case 'archived':
            base = applications.filter((a) => isApplicantArchived(a));
            break;
        }
      }
    }

    if (applyOfficeHourFilterToList) {
      const opts = {
        includeDrafts: true,
        includeSilentCompleted: activeTab === 'pipeline',
        genderFilter: officeHourGender,
        lagosOgunOnly: officeHourLagosOnly,
        adults18to30Only: officeHourAdults18to30Only,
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
    filters.status,
    showWithdrawnDrafts,
    showArchived,
    readinessBucket,
    referenceDayMs,
    applyOfficeHourFilterToList,
    hideWaSentInList,
    waSentIds,
    officeHourGender,
    officeHourLagosOnly,
    officeHourAdults18to30Only,
  ]);

  const nextCallMatchingCount = useMemo(() => {
    const seen = new Set<string>();
    let count = 0;

    for (const app of applications) {
      const email = (app.email || '').trim().toLowerCase();
      if (!email || !email.includes('@') || seen.has(email)) continue;

      const st = (app.status || '').trim().toLowerCase();
      if (UNIFIED_CLIENT_SUPPRESSED_STATUSES.has(st) || Boolean(app.emailOptOutAt)) continue;
      if (hideWaSentInList && waSentIds.has(app.id)) continue;

      if (activeTab === 'pipeline') {
        if (!app.isCompleted) continue;
        if (uninvitedCompletedOnly && Boolean(app.meetingInviteSentAt)) continue;
        if (skipAiFlaggedInBulk && (app.personalAntiAiPasted || app.boyStoryPasted)) continue;
        if (officeHourGender !== 'all') {
          const g = (app.gender || '').trim().toLowerCase();
          if (officeHourGender === 'male' && !g.startsWith('m')) continue;
          if (officeHourGender === 'female' && !g.startsWith('f')) continue;
        }
        if (officeHourLagosOnly && !isLagosOgunUniversity(app.university)) continue;
        if (officeHourAdults18to30Only) {
          const age = computeExactAgeFromDob(app.dateOfBirth);
          if (age === null || age < WRITER_MIN_AGE || age > WRITER_MAX_AGE) continue;
        }
        seen.add(email);
        count += 1;
      } else {
        if (app.isCompleted) continue;
        if (
          matchesOfficeHourFilter(app, {
            includeDrafts: true,
            includeSilentCompleted: false,
            genderFilter: officeHourGender,
            lagosOgunOnly: officeHourLagosOnly,
            adults18to30Only: officeHourAdults18to30Only,
          })
        ) {
          seen.add(email);
          count += 1;
        }
      }
    }

    return count;
  }, [
    applications,
    activeTab,
    hideWaSentInList,
    waSentIds,
    uninvitedCompletedOnly,
    skipAiFlaggedInBulk,
    officeHourGender,
    officeHourLagosOnly,
    officeHourAdults18to30Only,
  ]);

  const handleSwitchInviteMode = (app: WriterApplicationRecord, mode: CompletedInviteMode) => {
    setInviteMode(mode);
    setInviteFeedback(null);
    const copy =
      mode === 'reject_overqualified'
        ? buildOverqualifiedRejectionCopy({ fullName: app.fullName })
        : buildCompletedMeetingInviteCopy({
            fullName: app.fullName,
            meetingLink: officeHourLink,
            meetingTime: officeHourTime,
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
      meetingLink: officeHourLink,
      meetingTime: officeHourTime,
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

  const handleSendUnifiedNextCall = async () => {
    if (!unlockedPasscode) return;
    setSendingOfficeHour(true);
    setOfficeHourFeedback(null);

    const scope = activeTab === 'pipeline' ? 'completed_uninvited' : 'filtered_incomplete';
    const res = await sendUnifiedNextCallEmails(unlockedPasscode, {
      scope,
      meetingLink: officeHourLink,
      meetingTime: officeHourTime,
      targetIso: nextOfficeHourSession.startIso,
      genderFilter: officeHourGender,
      lagosOgunOnly: officeHourLagosOnly,
      adults18to30Only: officeHourAdults18to30Only,
      hideWaSent: hideWaSentInList,
      uninvitedCompletedOnly: activeTab === 'pipeline' ? uninvitedCompletedOnly : undefined,
      skipAiFlagged: activeTab === 'pipeline' ? skipAiFlaggedInBulk : undefined,
    });

    setSendingOfficeHour(false);

    if (!res.success && res.error) {
      setOfficeHourFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} Next Call email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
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

  const filteredProspects = useMemo(() => {
    const q = prospectSearch.trim().toLowerCase();
    return prospects.filter((p) => {
      if (!prospectShowArchived && (p.status === 'archived' || p.status === 'opted_out' || p.emailOptOutAt)) {
        return false;
      }
      if (prospectSourceFilter !== 'all' && p.sourceCsv !== prospectSourceFilter) {
        return false;
      }
      if (prospectAll3ReadyOnly && !isProspectAllThreeReady(p)) {
        return false;
      }
      if (prospectNotInvitedOnly && p.status !== 'pending') {
        return false;
      }
      if (q) {
        const haystack = [
          p.fullName,
          p.email,
          p.whatsappPhone,
          p.universityOrCity,
          p.details?.fieldOfStudy || '',
          p.details?.cgpa || '',
          p.roleOrTrack,
          p.sourceCsv,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    prospects,
    prospectSearch,
    prospectSourceFilter,
    prospectAll3ReadyOnly,
    prospectNotInvitedOnly,
    prospectShowArchived,
  ]);

  const unmessagedProspects = useMemo(
    () =>
      filteredProspects.filter(
        (p) => !isProspectMessaged(p) && p.status !== 'archived' && p.status !== 'opted_out' && !p.emailOptOutAt
      ),
    [filteredProspects]
  );

  const messagedProspects = useMemo(
    () =>
      filteredProspects.filter(
        (p) => isProspectMessaged(p) || p.status === 'archived' || p.status === 'opted_out' || Boolean(p.emailOptOutAt)
      ),
    [filteredProspects]
  );

  const filteredAttendances = useMemo(() => {
    const q = attendanceSearch.trim().toLowerCase();
    return attendances.filter((row) => {
      if (attendanceSessionFilter !== 'all' && row.sessionKey !== attendanceSessionFilter) {
        return false;
      }
      if (q) {
        const hay = [row.fullName, row.email, row.whatsappPhone, row.note || '', row.pipelineLabel]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attendances, attendanceSessionFilter, attendanceSearch]);

  const selectableFilteredProspects = useMemo(
    () => unmessagedProspects.filter((p) => isProspectSelectable(p)),
    [unmessagedProspects]
  );

  const handleToggleProspectSelect = (id: string) => {
    setSelectedProspectIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAllVisibleProspects = () => {
    const visibleIds = selectableFilteredProspects.map((p) => p.id);
    if (visibleIds.length === 0) return;
    const allSelected = visibleIds.every((id) => selectedProspectIds.has(id));
    setSelectedProspectIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleSelectNext25Prospects = () => {
    const uninvitedFirst = [
      ...selectableFilteredProspects.filter((p) => p.status === 'pending' && !selectedProspectIds.has(p.id)),
      ...selectableFilteredProspects.filter((p) => p.status !== 'pending' && !selectedProspectIds.has(p.id)),
    ];
    const batch = uninvitedFirst.slice(0, 25);
    if (batch.length === 0) return;
    setSelectedProspectIds((prev) => {
      const next = new Set(prev);
      batch.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const handleSendBatchProspectInvites = async () => {
    if (!unlockedPasscode || selectedProspectIds.size === 0) return;
    setSendingProspectBatch(true);
    setProspectFeedback(null);

    const idsToSend = Array.from(selectedProspectIds);
    const res = await sendBatchProspectApplyInvites(unlockedPasscode, idsToSend, 50, {
      meetingLink: officeHourLink,
      meetingTime: officeHourTime,
    });
    setSendingProspectBatch(false);

    if (!res.success && res.error) {
      setProspectFeedback({ type: 'error', text: res.error });
      return;
    }

    const summaryText = `Sent ${res.sentCount} Apply-Only invite email${res.sentCount === 1 ? '' : 's'} (skipped ${res.skippedCount}${
      res.failedCount > 0 ? `, failed ${res.failedCount}` : ''
    }).`;
    setProspectFeedback({
      type: res.failedCount > 0 ? 'error' : res.sentCount > 0 ? 'success' : 'info',
      text: res.errors.length > 0 ? `${summaryText} First error: ${res.errors[0]}` : summaryText,
    });

    if (res.sentCount > 0) {
      setSelectedProspectIds(new Set());
      void fetchProspectsData(unlockedPasscode);
    }
  };

  const handleProspectWhatsAppClick = (prospect: WriterProspectRecord) => {
    const nowIso = new Date().toISOString();
    setProspects((prev) =>
      prev.map((item) => (item.id === prospect.id ? { ...item, waSentAt: nowIso } : item))
    );
    if (!unlockedPasscode) return;
    void markProspectWhatsAppSentAdmin(unlockedPasscode, prospect.id).then((res) => {
      if (!res.success) {
        setProspectFeedback({
          type: 'error',
          text: res.error || 'Failed to record WhatsApp sent.',
        });
        void fetchProspectsData(unlockedPasscode);
      }
    });
  };

  const handleArchiveProspect = async (prospect: WriterProspectRecord) => {
    if (!unlockedPasscode) return;
    setProspectActionId(prospect.id);
    const res = await archiveProspectAdmin(unlockedPasscode, prospect.id, 'Archived from Past Leads tab');
    setProspectActionId(null);
    if (!res.success) {
      setProspectFeedback({ type: 'error', text: res.error || 'Failed to archive lead.' });
      return;
    }
    setSelectedProspectIds((prev) => {
      const next = new Set(prev);
      next.delete(prospect.id);
      return next;
    });
    setProspects((prev) =>
      prev.map((item) =>
        item.id === prospect.id
          ? { ...item, status: 'archived', notes: res.notes ?? item.notes }
          : item
      )
    );
    void fetchProspectsData(unlockedPasscode);
  };

  const handleUnarchiveProspect = async (prospect: WriterProspectRecord) => {
    if (!unlockedPasscode) return;
    setProspectActionId(prospect.id);
    const res = await unarchiveProspectAdmin(unlockedPasscode, prospect.id);
    setProspectActionId(null);
    if (!res.success) {
      setProspectFeedback({ type: 'error', text: res.error || 'Failed to restore lead.' });
      return;
    }
    const nextStatus = (res.status as WriterProspectStatus) || 'pending';
    setProspects((prev) =>
      prev.map((item) => (item.id === prospect.id ? { ...item, status: nextStatus } : item))
    );
    void fetchProspectsData(unlockedPasscode);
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
    } else if (samplePreviewTab === 'prospect_apply') {
      const sampleProspect = filteredProspects[0] || prospects[0];
      const email = buildProspectApplyInviteEmail({
        fullName: sampleProspect?.fullName || 'Chidinma Adeyemi',
        sourceCsv: sampleProspect?.sourceCsv || 'research_team',
        optOutUrl: 'https://foodnerve.com/writers/opt-out?prospectId=demo&token=preview',
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
      });
      subject = email.subject;
      html = email.html;
      whatsapp = buildProspectApplyWhatsApp({
        fullName: sampleProspect?.fullName || 'Chidinma Adeyemi',
        sourceCsv: sampleProspect?.sourceCsv || 'research_team',
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
      });
    } else if (samplePreviewTab === 'completed_standard') {
      const copy = buildCompletedMeetingInviteCopy({
        fullName: sampleName,
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
        mode: 'standard',
      });
      subject = copy.subject;
      html = renderMeetingInviteHtml({
        subject: copy.subject,
        bodyText: copy.bodyText,
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
      });
      whatsapp = copy.bodyText;
    } else {
      const copy = buildCompletedMeetingInviteCopy({
        fullName: sampleName,
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
        mode: 'ai_personal',
      });
      subject = copy.subject;
      html = renderMeetingInviteHtml({
        subject: copy.subject,
        bodyText: copy.bodyText,
        meetingLink: officeHourLink,
        meetingTime: officeHourTime,
      });
      whatsapp = copy.bodyText;
    }

    return {
      subject,
      html: html.replaceAll('https://foodnerve.com/api/writers/countdown', '/api/writers/countdown'),
      whatsapp,
    };
  }, [
    samplePreviewTab,
    selectedApplicant,
    filteredProspects,
    prospects,
    officeHourLink,
    officeHourTime,
    nextOfficeHourSession,
  ]);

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
    const archived = isApplicantArchived(app);
    const parsedWithdraw = optedOut ? parseWithdrawReason(app.withdrawReason) : null;
    const draftStage = !app.isCompleted ? classifyDraftDropOff(app) : null;
    const antiAiWords = countWords(app.personalAntiAiText);
    const boyStoryWords = countWords(app.boyStoryText);
    const founderSearchWords = countWords(app.aiFounderSearchText);
    const ageLabel = computeAgeLabel(app.dateOfBirth);
    const waDigits = formatWhatsappWaMe(app.whatsappPhone);
    const playableVideo = isDirectPlayableVideo(app);
    const proofIsImage = isImageUrl(app.schoolAgeProofUrl) && !proofPreviewFailed[app.id];
    const detailWaHref = buildOfficeHourWaHref(app);
    const detailWaSent = waSentIds.has(app.id);
    const shortCallTime = nextOfficeHourSession.shortTimeLabel.replace(/\s*WAT$/i, '');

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
                {app.isCompleted && (() => {
                  const obMeta = getContributorChipMeta(app.contributorOnboarding);
                  return (
                    <Chip
                      icon={<UserCheck size={13} />}
                      label={`Onboarding: ${obMeta.label}`}
                      size="small"
                      sx={{
                        fontFamily: FONT_BODY,
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        bgcolor: obMeta.bg,
                        color: obMeta.color,
                        border: `1.5px solid ${obMeta.border}`,
                      }}
                    />
                  );
                })()}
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
            ) : archived ? (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                <Chip
                  icon={<Archive size={13} />}
                  label={app.archiveReason ? `Archived · ${app.archiveReason}` : 'Archived'}
                  size="small"
                  sx={{
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.74rem',
                    bgcolor: STATUS_META.archived.bg,
                    color: STATUS_META.archived.color,
                    border: `1.5px solid ${STATUS_META.archived.border}`,
                  }}
                />
                <Button
                  type="button"
                  variant="outlined"
                  disabled={archivingAppId === app.id}
                  startIcon={
                    archivingAppId === app.id ? <CircularProgress size={14} color="inherit" /> : <ArchiveRestore size={15} />
                  }
                  onClick={() => handleUnarchiveDraft(app)}
                  sx={{
                    borderColor: PALETTE.emeraldBorder,
                    borderWidth: '1.5px',
                    color: PALETTE.forest,
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                    borderRadius: '12px',
                    bgcolor: '#FFFFFF',
                  }}
                >
                  Unarchive
                </Button>
              </Stack>
            ) : (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                {detailWaHref && (
                  <Button
                    component="a"
                    href={detailWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant={detailWaSent ? 'outlined' : 'contained'}
                    startIcon={detailWaSent ? <CheckCircle2 size={15} /> : <MessageCircle size={15} />}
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
                            bgcolor: PALETTE.emerald,
                            color: '#FFFFFF',
                            boxShadow: '0 6px 18px rgba(5, 150, 105, 0.22)',
                            '&:hover': { bgcolor: PALETTE.forest },
                          }),
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                      px: 2,
                      py: 0.95,
                    }}
                  >
                    {detailWaSent
                      ? 'WA Sent ✓'
                      : app.isCompleted
                        ? `WhatsApp ${nextOfficeHourSession.shortDateLabel} ${shortCallTime}`
                        : 'WhatsApp Call + Continue Link'}
                  </Button>
                )}

                {app.status !== 'joined_call' ? (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={markingJoinedCallId === app.id}
                    startIcon={
                      markingJoinedCallId === app.id ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <UserCheck size={15} />
                      )
                    }
                    onClick={() => handleMarkJoinedCall(app)}
                    sx={{
                      borderColor: STATUS_META.joined_call.border,
                      borderWidth: '1.5px',
                      color: STATUS_META.joined_call.color,
                      bgcolor: STATUS_META.joined_call.bg,
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                      '&:hover': { bgcolor: 'rgba(13, 148, 136, 0.22)', borderColor: '#0F766E' },
                    }}
                  >
                    {markingJoinedCallId === app.id ? 'Saving…' : 'Mark Joined Call'}
                  </Button>
                ) : (
                  <Chip
                    icon={<CheckCircle2 size={14} />}
                    label="Joined Call ✓"
                    sx={{
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      bgcolor: STATUS_META.joined_call.bg,
                      color: STATUS_META.joined_call.color,
                      border: `1.5px solid ${STATUS_META.joined_call.border}`,
                    }}
                  />
                )}

                {app.isCompleted && (
                  <Button
                    type="button"
                    variant={app.contributorOnboarding ? 'outlined' : 'contained'}
                    startIcon={<UserPlus size={15} />}
                    onClick={() => openContributorInviteModal(app)}
                    sx={{
                      ...(app.contributorOnboarding
                        ? {
                            borderColor: PALETTE.emeraldBorder,
                            borderWidth: '1.5px',
                            bgcolor: '#FFFFFF',
                            color: PALETTE.forest,
                            '&:hover': { bgcolor: PALETTE.emeraldGlass },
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
                      px: 1.75,
                    }}
                  >
                    {app.contributorOnboarding ? 'Manage Invite' : 'Account & Onboarding Invite'}
                  </Button>
                )}

                {!app.isCompleted && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={!app.email || sendingReminderId === app.id}
                    startIcon={sendingReminderId === app.id ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                    onClick={() => handleSendDraftReminder(app)}
                    sx={{
                      borderColor: PALETTE.amberBorder,
                      borderWidth: '1.5px',
                      bgcolor: PALETTE.amberGlass,
                      color: '#92400E',
                      fontFamily: FONT_BODY,
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textTransform: 'none',
                      borderRadius: '12px',
                      '&:hover': { bgcolor: 'rgba(217, 119, 6, 0.20)', borderColor: PALETTE.amber },
                    }}
                  >
                    {sendingReminderId === app.id
                      ? 'Sending…'
                      : app.reminderCount > 0
                        ? `Resend Reminder (${app.reminderCount})`
                        : 'Email Reminder'}
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outlined"
                  disabled={archivingAppId === app.id}
                  startIcon={archivingAppId === app.id ? <CircularProgress size={14} color="inherit" /> : <Archive size={15} />}
                  onClick={(e) => openArchiveMenu(e, app)}
                  sx={{
                    borderColor: PALETTE.glassBorderStrong,
                    borderWidth: '1.5px',
                    color: PALETTE.inkMuted,
                    bgcolor: '#FFFFFF',
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                    borderRadius: '12px',
                    '&:hover': { bgcolor: 'rgba(100, 116, 139, 0.08)', borderColor: '#475569' },
                  }}
                >
                  Archive
                </Button>
              </Stack>
            )}
          </Stack>

          {archived && (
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
                Archived{app.archivedAt ? ` on ${formatDateTime(app.archivedAt)}` : ''}
                {app.archiveReason ? ` · Reason: ${app.archiveReason}` : ''} · Suppressed from all bulk emails &amp; WhatsApp lists.
              </Typography>
            </Box>
          )}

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
                  Standard Call Invite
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
                slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
              />
              <TextField
                fullWidth
                multiline
                minRows={5}
                label="Personal Message (sent identically via Email & WhatsApp)"
                value={inviteBody}
                onChange={(e) => setInviteBody(e.target.value)}
                helperText="Edits above apply to both Send Custom Invite Email and Send This Message on WhatsApp."
                slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px', lineHeight: 1.55 } } }}
              />

              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', pt: 0.25 }}>
                <Button
                  type="button"
                  variant="contained"
                  disabled={optedOut || archived || !app.email || sendingInvite || !inviteSubject.trim() || !inviteBody.trim()}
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

                {!optedOut && !archived && waDigits && (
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

                {inviteMode !== 'reject_overqualified' && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={optedOut || archived || stampingInvite}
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
              {archived ? (
                <Button
                  type="button"
                  variant="outlined"
                  disabled={archivingAppId === app.id || savingReview}
                  startIcon={archivingAppId === app.id ? <CircularProgress size={15} color="inherit" /> : <ArchiveRestore size={15} />}
                  onClick={() => handleUnarchiveDraft(app)}
                  sx={{
                    borderColor: PALETTE.emeraldBorder,
                    borderWidth: '1.5px',
                    color: PALETTE.forest,
                    borderRadius: '12px',
                    px: 2,
                    py: 1,
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'none',
                  }}
                >
                  Unarchive
                </Button>
              ) : (
                !optedOut && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={archivingAppId === app.id || savingReview}
                    startIcon={archivingAppId === app.id ? <CircularProgress size={15} color="inherit" /> : <Archive size={15} />}
                    onClick={(e) => openArchiveMenu(e, app)}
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
                    Archive
                  </Button>
                )
              )}
              {!optedOut &&
                !archived &&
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
        pt: { xs: 18, md: 17 },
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
                slotProps={{ input: { sx: { borderRadius: '13px', fontSize: '16px' } } }}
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
                  startIcon={loading || prospectsLoading || attendancesLoading ? <CircularProgress size={14} /> : <RefreshCw size={15} />}
                  disabled={loading || prospectsLoading || attendancesLoading}
                  onClick={() => {
                    if (activeTab === 'prospects') {
                      void fetchProspectsData(unlockedPasscode);
                      void fetchAttendancesData(unlockedPasscode);
                    } else if (activeTab === 'attendance') {
                      void fetchAttendancesData(unlockedPasscode);
                    } else {
                      void fetchAdminData(unlockedPasscode, filters, false, activeTab);
                      void fetchProspectsData(unlockedPasscode);
                      void fetchAttendancesData(unlockedPasscode);
                    }
                  }}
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
                    setProspects([]);
                    setProspectStats(null);
                    setAttendances([]);
                    setAttendanceSessions([]);
                    setSelectedProspectIds(new Set());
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
                  sub: `${stats?.incompleteCount ?? 0} active drafts · ${stats?.archivedCount ?? 0} archived`,
                  accent: PALETTE.ink,
                  icon: <Users size={18} color={PALETTE.emerald} />,
                },
                {
                  label: 'Shortlisted',
                  value: String(stats?.shortlisted ?? 0),
                  sub: `${stats?.joinedCallCount ?? 0} joined call`,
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

            {/* Main Four-Tab Shell */}
            <Paper elevation={0} sx={{ ...GLASS_CARD_SX, overflow: 'hidden', borderRadius: '22px' }}>
              <Tabs
                value={activeTab}
                onChange={(_, val: ReviewTabValue) => {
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
                <Tab
                  value="prospects"
                  icon={<UserPlus size={16} />}
                  iconPosition="start"
                  label={`Past Leads (${prospectStats?.total ?? prospects.length})`}
                />
                <Tab
                  value="attendance"
                  icon={<CalendarCheck size={16} />}
                  iconPosition="start"
                  label={`Call Attendance (${attendances.length})`}
                />
              </Tabs>

              {/* TAB 1 & TAB 2: COMPLETED PIPELINE & INCOMPLETE DRAFTS */}
              {(activeTab === 'pipeline' || activeTab === 'incomplete') && (
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  {/* Unified Next Call Invite Bar */}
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
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={1}
                        sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
                      >
                        <Box>
                          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.02rem', color: PALETTE.ink }}>
                            Next Call Invite Bar &mdash; {nextOfficeHourSession.shortDateLabel} &middot; {nextOfficeHourSession.shortTimeLabel}
                          </Typography>
                          <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                            {activeTab === 'pipeline'
                              ? 'One email action & one WhatsApp button per card for completed applicants. Automatically excludes Archived, Joined Call, and Opted-Out rows.'
                              : 'Invite active incomplete drafts to the live Q&A call with their saved resume link. Automatically excludes Archived, Joined Call, and Opted-Out drafts.'}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                          {activeTab === 'pipeline' && (
                            <Button
                              type="button"
                              size="small"
                              variant="contained"
                              startIcon={<UserPlus size={14} />}
                              onClick={() => openContributorInviteModal(null)}
                              sx={{
                                borderRadius: '11px',
                                bgcolor: PALETTE.forest,
                                color: '#FFFFFF',
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                textTransform: 'none',
                                whiteSpace: 'nowrap',
                                px: 1.5,
                                py: 0.65,
                                '&:hover': { bgcolor: PALETTE.emerald },
                              }}
                            >
                              Manual Contributor Invite
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="small"
                            variant="outlined"
                            startIcon={copiedCheckInLink ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                            onClick={handleCopyCheckInLink}
                            sx={{
                              borderRadius: '11px',
                              borderColor: copiedCheckInLink ? PALETTE.emerald : PALETTE.emeraldBorder,
                              borderWidth: '1.5px',
                              bgcolor: copiedCheckInLink ? PALETTE.emeraldGlass : '#FFFFFF',
                              color: PALETTE.forest,
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              textTransform: 'none',
                              whiteSpace: 'nowrap',
                              px: 1.5,
                              py: 0.65,
                            }}
                          >
                            {copiedCheckInLink ? 'Check-In Link Copied ✓' : 'Copy Call Check-In Link'}
                          </Button>
                        </Stack>
                      </Stack>

                      <Grid container spacing={1.5}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Next Call Time"
                            value={officeHourTime}
                            onChange={(e) => setOfficeHourTime(e.target.value)}
                            slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Google Meet Link"
                            value={officeHourLink}
                            onChange={(e) => setOfficeHourLink(e.target.value)}
                            slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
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
                          label={`Lagos & Ogun: ${officeHourLagosOnly ? 'ON' : 'OFF'}`}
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
                          label={`Ages ${WRITER_MIN_AGE}–${WRITER_MAX_AGE}: ${officeHourAdults18to30Only ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setOfficeHourAdults18to30Only((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: officeHourAdults18to30Only ? PALETTE.emeraldGlass : '#FFFFFF',
                            color: officeHourAdults18to30Only ? PALETTE.forest : PALETTE.inkMuted,
                            border: `1.5px solid ${officeHourAdults18to30Only ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                          }}
                        />
                        {activeTab === 'pipeline' && (
                          <>
                            <Chip
                              label={`Uninvited Only: ${uninvitedCompletedOnly ? 'ON' : 'OFF'}`}
                              size="small"
                              onClick={() => setUninvitedCompletedOnly((v) => !v)}
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                bgcolor: uninvitedCompletedOnly ? 'rgba(37, 99, 235, 0.12)' : '#FFFFFF',
                                color: uninvitedCompletedOnly ? '#1D4ED8' : PALETTE.inkMuted,
                                border: `1.5px solid ${uninvitedCompletedOnly ? 'rgba(37, 99, 235, 0.35)' : PALETTE.glassBorder}`,
                              }}
                            />
                            <Chip
                              label={`Skip AI-Flagged: ${skipAiFlaggedInBulk ? 'ON' : 'OFF'}`}
                              size="small"
                              onClick={() => setSkipAiFlaggedInBulk((v) => !v)}
                              sx={{
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                bgcolor: skipAiFlaggedInBulk ? PALETTE.amberGlass : '#FFFFFF',
                                color: skipAiFlaggedInBulk ? '#92400E' : PALETTE.inkMuted,
                                border: `1.5px solid ${skipAiFlaggedInBulk ? PALETTE.amberBorder : PALETTE.glassBorder}`,
                              }}
                            />
                          </>
                        )}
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
                        {waSentIds.size > 0 && (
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
                        )}
                        {activeTab === 'incomplete' && (
                          <Chip
                            label={`Show Withdrawn (${withdrawnDraftCount})`}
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
                        <Chip
                          label={`Show Archived (${archivedInTabCount})`}
                          size="small"
                          onClick={() => setShowArchived((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: showArchived ? '#475569' : '#FFFFFF',
                            color: showArchived ? '#FFFFFF' : PALETTE.inkMuted,
                            border: `1.5px solid ${showArchived ? '#475569' : PALETTE.glassBorder}`,
                          }}
                        />
                      </Stack>

                      {activeTab === 'incomplete' && (
                        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                          <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: PALETTE.inkSubtle, mr: 0.25 }}>
                            Active Draft Stages:
                          </Typography>
                          {(
                            [
                              ['60s Video', draftStageSummary.video_stuck, 'error'],
                              ['ID Proof', draftStageSummary.proof_stuck, 'warning'],
                              ['Page 3', draftStageSummary.page3_writing, 'error'],
                              ['Page 2', draftStageSummary.page2_prompt, 'info'],
                              ['Page 1', draftStageSummary.page1_profile, 'default'],
                            ] as Array<[string, number, DraftStageInfo['chipColor']]>
                          ).map(([label, count, color]) => (
                            <Chip
                              key={label}
                              label={`${label}: ${count}`}
                              size="small"
                              sx={{
                                height: 22,
                                fontFamily: FONT_BODY,
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                bgcolor: STAGE_CHIP_STYLE[color].bg,
                                color: STAGE_CHIP_STYLE[color].color,
                                border: `1.5px solid ${STAGE_CHIP_STYLE[color].border}`,
                              }}
                            />
                          ))}
                        </Stack>
                      )}

                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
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
                            px: 2,
                            py: 0.9,
                          }}
                        >
                          Preview Email
                        </Button>
                        <Button
                          type="button"
                          variant="contained"
                          disabled={sendingOfficeHour || nextCallMatchingCount === 0}
                          startIcon={sendingOfficeHour ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />}
                          onClick={handleSendUnifiedNextCall}
                          sx={{
                            bgcolor: PALETTE.forest,
                            color: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.84rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            px: 2.4,
                            py: 0.95,
                            '&:hover': { bgcolor: PALETTE.emerald },
                          }}
                        >
                          {sendingOfficeHour
                            ? 'Sending…'
                            : activeTab === 'pipeline'
                              ? `Email Matching Completed (${nextCallMatchingCount})`
                              : `Email Matching Drafts (${nextCallMatchingCount})`}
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
                          ['all', `All Active (${completedBucketCounts.all})`, PALETTE.forest],
                          ['ready_now', `Ready Now ≤7d (${completedBucketCounts.ready_now})`, '#047857'],
                          ['ready_later', `Ready Later (${completedBucketCounts.ready_later})`, '#1D4ED8'],
                          ['joined_call', `Joined Call (${completedBucketCounts.joined_call})`, '#0F766E'],
                          ['invited', `Invited (${completedBucketCounts.invited})`, '#065F46'],
                          ['accepted', `Accepted / On-Site (${completedBucketCounts.accepted})`, '#7C3AED'],
                          ['rejected', `Rejected (${completedBucketCounts.rejected})`, '#B91C1C'],
                          ['withdrawn', `Withdrawn (${completedBucketCounts.withdrawn})`, '#475569'],
                          ...(completedBucketCounts.archived > 0
                            ? ([['archived', `Archived (${completedBucketCounts.archived})`, '#64748B']] as Array<
                                [ReadinessBucket, string, string]
                              >)
                            : []),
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
                            const archived = isApplicantArchived(app);
                            const sMeta = STATUS_META[app.status as WriterApplicationStatus] || STATUS_META.new;
                            const draftStage = !app.isCompleted ? classifyDraftDropOff(app) : null;
                            const appAge = computeAgeNumber(app.dateOfBirth);
                            const readyNow = isReadyNowStart(app.availableStartDate, referenceDayMs);
                            const anyPasted = app.personalAntiAiPasted || app.boyStoryPasted;
                            const waOfficeHref = buildOfficeHourWaHref(app);
                            const waSent = waSentIds.has(app.id);
                            const waSentEver = Boolean(app.waOfficeHourSentAt);
                            const emailed = appHasEmailSent(app);
                            const normAppEmail = (app.email || '').trim().toLowerCase();
                            const isFromPastLead =
                              prospectMatchSets.appIds.has(app.id) ||
                              (Boolean(normAppEmail) && prospectMatchSets.emails.has(normAppEmail));
                            const hasCheckedInCall =
                              attendanceMatchSets.appIds.has(app.id) ||
                              (Boolean(normAppEmail) && attendanceMatchSets.emails.has(normAppEmail));
                            const shortCallTime = nextOfficeHourSession.shortTimeLabel.replace(/\s*WAT$/i, '');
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
                                  opacity: archived ? 0.8 : 1,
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
                                  {isFromPastLead && (
                                    <Chip
                                      label="From Past Lead"
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.67rem',
                                        fontWeight: 700,
                                        bgcolor: 'rgba(99, 102, 241, 0.11)',
                                        color: '#4338CA',
                                        border: '1px solid rgba(99, 102, 241, 0.30)',
                                      }}
                                    />
                                  )}
                                  {hasCheckedInCall && (
                                    <Chip
                                      icon={<CalendarCheck size={11} />}
                                      label="Attended Call ✓"
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.67rem',
                                        fontWeight: 700,
                                        bgcolor: 'rgba(13, 148, 136, 0.14)',
                                        color: '#0F766E',
                                        border: '1px solid rgba(13, 148, 136, 0.35)',
                                      }}
                                    />
                                  )}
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
                                        border: `1.5px solid ${STAGE_CHIP_STYLE[draftStage.chipColor].border}`,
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
                                  {appAge !== null && (
                                    <Chip
                                      label={`${appAge} yrs`}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor:
                                          appAge < WRITER_MIN_AGE || appAge > WRITER_MAX_AGE
                                            ? 'rgba(220, 38, 38, 0.10)'
                                            : 'rgba(15, 23, 42, 0.06)',
                                        color:
                                          appAge < WRITER_MIN_AGE || appAge > WRITER_MAX_AGE
                                            ? '#B91C1C'
                                            : PALETTE.ink,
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

                                  {/* Explicit Outreach Tracking Badges: Emailed vs WA Sent vs Uncontacted */}
                                  {emailed && (
                                    <Tooltip
                                      title={
                                        app.isCompleted
                                          ? `Emailed ${formatDateTime(app.meetingInviteSentAt)}`
                                          : `Emailed ${app.reminderCount}× · Last ${formatDateTime(app.reminderSentAt)}`
                                      }
                                    >
                                      <Chip
                                        icon={<Mail size={11} />}
                                        label={
                                          !app.isCompleted && app.reminderCount > 1
                                            ? `Emailed ✓ (${app.reminderCount}×)`
                                            : 'Emailed ✓'
                                        }
                                        size="small"
                                        sx={{
                                          height: 21,
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          bgcolor: 'rgba(37, 99, 235, 0.10)',
                                          color: '#1D4ED8',
                                          border: '1.5px solid rgba(37, 99, 235, 0.30)',
                                        }}
                                      />
                                    </Tooltip>
                                  )}
                                  {waSent ? (
                                    <Tooltip title={`WhatsApp sent for ${nextOfficeHourSession.shortDateLabel} (${formatDateTime(app.waOfficeHourSentAt)})`}>
                                      <Chip
                                        icon={<MessageCircle size={11} />}
                                        label="WA Sent ✓"
                                        size="small"
                                        sx={{
                                          height: 21,
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          bgcolor: PALETTE.emeraldGlass,
                                          color: PALETTE.forest,
                                          border: `1.5px solid ${PALETTE.emeraldBorder}`,
                                        }}
                                      />
                                    </Tooltip>
                                  ) : waSentEver ? (
                                    <Tooltip
                                      title={`WhatsApp sent earlier (${formatDateTime(app.waOfficeHourSentAt)}${
                                        app.waOfficeHourSession ? ` · Session ${app.waOfficeHourSession}` : ''
                                      })`}
                                    >
                                      <Chip
                                        icon={<MessageCircle size={11} />}
                                        label="WA Sent ✓ (Prev)"
                                        size="small"
                                        sx={{
                                          height: 21,
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          bgcolor: STATUS_META.joined_call.bg,
                                          color: STATUS_META.joined_call.color,
                                          border: `1.5px solid ${STATUS_META.joined_call.border}`,
                                        }}
                                      />
                                    </Tooltip>
                                  ) : null}
                                  {!emailed && !waSentEver && !optedOut && !archived && app.status !== 'joined_call' && (
                                    <Chip
                                      label={app.email ? 'Uncontacted' : 'No email yet'}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: 'rgba(100, 116, 139, 0.10)',
                                        color: PALETTE.inkSubtle,
                                        border: `1.5px solid ${PALETTE.glassBorder}`,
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
                                  {app.isCompleted && (() => {
                                    const obMeta = getContributorChipMeta(app.contributorOnboarding);
                                    return (
                                      <Chip
                                        label={obMeta.label}
                                        size="small"
                                        sx={{
                                          height: 21,
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          bgcolor: obMeta.bg,
                                          color: obMeta.color,
                                          border: `1.5px solid ${obMeta.border}`,
                                        }}
                                      />
                                    );
                                  })()}
                                </Stack>

                                {optedOut ? (
                                  <Box sx={{ mt: 1.25, pt: 1, borderTop: `1px solid ${PALETTE.glassBorder}` }}>
                                    {renderOptedOutBadges(app, true)}
                                  </Box>
                                ) : archived ? (
                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{
                                      mt: 1.25,
                                      pt: 1,
                                      borderTop: `1px solid ${PALETTE.glassBorder}`,
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                    }}
                                  >
                                    <Typography
                                      sx={{
                                        fontSize: '0.73rem',
                                        fontWeight: 700,
                                        color: PALETTE.inkMuted,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {app.archiveReason || 'Archived'}
                                    </Typography>
                                    <Button
                                      type="button"
                                      size="small"
                                      variant="outlined"
                                      disabled={archivingAppId === app.id}
                                      startIcon={
                                        archivingAppId === app.id ? (
                                          <CircularProgress size={12} color="inherit" />
                                        ) : (
                                          <ArchiveRestore size={13} />
                                        )
                                      }
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void handleUnarchiveDraft(app);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
                                      }}
                                      sx={{
                                        flexShrink: 0,
                                        borderColor: PALETTE.emeraldBorder,
                                        borderWidth: '1.5px',
                                        color: PALETTE.forest,
                                        fontFamily: FONT_BODY,
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        textTransform: 'none',
                                        borderRadius: '9px',
                                        px: 1.2,
                                        py: 0.35,
                                      }}
                                    >
                                      Unarchive
                                    </Button>
                                  </Stack>
                                ) : waOfficeHref || !app.isCompleted ? (
                                  <Stack
                                    direction="row"
                                    spacing={0.85}
                                    sx={{ mt: 1.25, pt: 1, borderTop: `1px solid ${PALETTE.glassBorder}`, alignItems: 'center' }}
                                  >
                                    {waOfficeHref && (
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
                                          fontSize: '0.76rem',
                                          textTransform: 'none',
                                          borderRadius: '10px',
                                          py: 0.7,
                                        }}
                                      >
                                        {waSent
                                          ? 'WA Sent ✓ (Resend)'
                                          : app.isCompleted
                                            ? `WhatsApp ${nextOfficeHourSession.shortDateLabel} ${shortCallTime}`
                                            : 'WhatsApp Call + Continue'}
                                      </Button>
                                    )}
                                    {!app.isCompleted && (
                                      <Button
                                        type="button"
                                        size="small"
                                        variant="outlined"
                                        disabled={archivingAppId === app.id}
                                        startIcon={
                                          archivingAppId === app.id ? (
                                            <CircularProgress size={13} color="inherit" />
                                          ) : (
                                            <Archive size={13} />
                                          )
                                        }
                                        onClick={(e) => openArchiveMenu(e, app)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
                                        }}
                                        sx={{
                                          flexShrink: 0,
                                          borderColor: PALETTE.glassBorderStrong,
                                          borderWidth: '1.5px',
                                          color: PALETTE.inkMuted,
                                          bgcolor: '#FFFFFF',
                                          fontFamily: FONT_BODY,
                                          fontWeight: 700,
                                          fontSize: '0.75rem',
                                          textTransform: 'none',
                                          borderRadius: '10px',
                                          px: 1.25,
                                          py: 0.7,
                                          '&:hover': { bgcolor: 'rgba(100, 116, 139, 0.09)', borderColor: '#475569' },
                                        }}
                                      >
                                        Archive
                                      </Button>
                                    )}
                                  </Stack>
                                ) : null}
                                {app.isCompleted && !optedOut && !archived && (
                                  <Box sx={{ mt: 0.9 }}>
                                    <Button
                                      type="button"
                                      size="small"
                                      fullWidth
                                      variant="outlined"
                                      startIcon={<UserPlus size={13} />}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openContributorInviteModal(app);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
                                      }}
                                      sx={{
                                        borderColor: app.contributorOnboarding
                                          ? PALETTE.emeraldBorder
                                          : PALETTE.glassBorderStrong,
                                        borderWidth: '1.5px',
                                        color: app.contributorOnboarding ? PALETTE.forest : PALETTE.ink,
                                        bgcolor: app.contributorOnboarding
                                          ? 'rgba(16, 185, 129, 0.05)'
                                          : '#FFFFFF',
                                        fontFamily: FONT_BODY,
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        textTransform: 'none',
                                        borderRadius: '10px',
                                        py: 0.55,
                                        '&:hover': {
                                          bgcolor: PALETTE.emeraldGlass,
                                          borderColor: PALETTE.emerald,
                                        },
                                      }}
                                    >
                                      {app.contributorOnboarding ? 'Manage Invite' : 'Account & Onboarding Invite'}
                                    </Button>
                                  </Box>
                                )}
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
                        '& .MuiTableCell-root': { px: 1.15, py: 1.05 },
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

              {/* TAB 4: PAST LEADS (APPLY ONLY) */}
              {activeTab === 'prospects' && (
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  {/* Past Leads Apply-Only Toolbar */}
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
                        <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.02rem', color: PALETTE.ink }}>
                          Past Team Leads &mdash; Apply Invite + Live Q&amp;A Option
                        </Typography>
                        <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                          Primary button invites past Creative &amp; Research leads to apply at{' '}
                          <strong>{PAST_LEAD_APPLY_URL}</strong>, with a dynamic note for the next Sun/Tue live Q&amp;A call (
                          <strong>{officeHourTime}</strong>) in case they have questions, plus live auto-reconciliation against submitted applications.
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        <Chip
                          label={`Total: ${prospectStats?.total ?? prospects.length}`}
                          size="small"
                          sx={{ fontWeight: 700, bgcolor: '#FFFFFF', border: `1.5px solid ${PALETTE.glassBorder}` }}
                        />
                        <Chip
                          label={`Not Sent: ${prospectStats?.pending ?? 0}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: PROSPECT_STATUS_META.pending.bg,
                            color: PROSPECT_STATUS_META.pending.color,
                            border: `1.5px solid ${PROSPECT_STATUS_META.pending.border}`,
                          }}
                        />
                        <Chip
                          label={`Email Sent: ${prospectStats?.invited ?? 0}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: PROSPECT_STATUS_META.invited.bg,
                            color: PROSPECT_STATUS_META.invited.color,
                            border: `1.5px solid ${PROSPECT_STATUS_META.invited.border}`,
                          }}
                        />
                        <Chip
                          label={`WA Sent: ${prospectStats?.waSent ?? 0}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: PALETTE.emeraldGlass,
                            color: PALETTE.forest,
                            border: `1.5px solid ${PALETTE.emeraldBorder}`,
                          }}
                        />
                        <Chip
                          label={`Started Form (Draft): ${prospectStats?.startedDraft ?? 0}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: 'rgba(217, 119, 6, 0.12)',
                            color: '#92400E',
                            border: '1.5px solid rgba(217, 119, 6, 0.34)',
                          }}
                        />
                        <Chip
                          label={`Completed App ✓: ${prospectStats?.completedApp ?? 0}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: PROSPECT_STATUS_META.applied.bg,
                            color: PROSPECT_STATUS_META.applied.color,
                            border: `1.5px solid ${PROSPECT_STATUS_META.applied.border}`,
                          }}
                        />
                      </Stack>

                      <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Grid size={{ xs: 12, md: 5 }}>
                          <TextField
                            fullWidth
                            size="small"
                            placeholder="Search name, email, phone, school, department, or CGPA..."
                            value={prospectSearch}
                            onChange={(e) => setProspectSearch(e.target.value)}
                            slotProps={{
                              input: {
                                sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' },
                                startAdornment: (
                                  <InputAdornment position="start">
                                    <Search size={15} color={PALETTE.inkSubtle} />
                                  </InputAdornment>
                                ),
                                endAdornment: prospectSearch ? (
                                  <InputAdornment position="end">
                                    <IconButton
                                      aria-label="Clear past leads search"
                                      size="small"
                                      onClick={() => setProspectSearch('')}
                                    >
                                      <X size={14} />
                                    </IconButton>
                                  </InputAdornment>
                                ) : undefined,
                              },
                            }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <TextField
                            select
                            fullWidth
                            size="small"
                            label="Source CSV"
                            value={prospectSourceFilter}
                            onChange={(e) =>
                              setProspectSourceFilter(
                                e.target.value as 'all' | 'creative_team' | 'research_team' | 'research_team_1'
                              )
                            }
                            slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                          >
                            <MenuItem value="all">
                              All Sources ({prospectStats?.total ?? prospects.length})
                            </MenuItem>
                            <MenuItem value="creative_team">
                              Creative Team ({prospectStats?.bySourceCsv?.creative_team ?? 0})
                            </MenuItem>
                            <MenuItem value="research_team">
                              Research Team ({prospectStats?.bySourceCsv?.research_team ?? 0})
                            </MenuItem>
                            <MenuItem value="research_team_1">
                              Research Team 1 ({prospectStats?.bySourceCsv?.research_team_1 ?? 0})
                            </MenuItem>
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                          <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: PALETTE.inkMuted, textAlign: { md: 'right' } }}>
                            Showing {filteredProspects.length} of {prospects.length} · Selected: {selectedProspectIds.size}
                          </Typography>
                        </Grid>
                      </Grid>

                      <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                        <Chip
                          label={`All-3-Ready (Relocate + Flatmate + PC): ${prospectAll3ReadyOnly ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setProspectAll3ReadyOnly((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: prospectAll3ReadyOnly ? PALETTE.emeraldGlass : '#FFFFFF',
                            color: prospectAll3ReadyOnly ? PALETTE.forest : PALETTE.inkMuted,
                            border: `1.5px solid ${prospectAll3ReadyOnly ? PALETTE.emeraldBorder : PALETTE.glassBorder}`,
                          }}
                        />
                        <Chip
                          label={`Not Invited Only: ${prospectNotInvitedOnly ? 'ON' : 'OFF'}`}
                          size="small"
                          onClick={() => setProspectNotInvitedOnly((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: prospectNotInvitedOnly ? 'rgba(37, 99, 235, 0.12)' : '#FFFFFF',
                            color: prospectNotInvitedOnly ? '#1D4ED8' : PALETTE.inkMuted,
                            border: `1.5px solid ${prospectNotInvitedOnly ? 'rgba(37, 99, 235, 0.35)' : PALETTE.glassBorder}`,
                          }}
                        />
                        <Chip
                          label={`Show Archived / Opted Out (${(prospectStats?.archived ?? 0) + (prospectStats?.optedOut ?? 0)})`}
                          size="small"
                          onClick={() => setProspectShowArchived((v) => !v)}
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            bgcolor: prospectShowArchived ? '#475569' : '#FFFFFF',
                            color: prospectShowArchived ? '#FFFFFF' : PALETTE.inkMuted,
                            border: `1.5px solid ${prospectShowArchived ? '#475569' : PALETTE.glassBorder}`,
                          }}
                        />
                      </Stack>

                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                        <Button
                          type="button"
                          variant="outlined"
                          size="small"
                          disabled={selectableFilteredProspects.length === 0}
                          onClick={handleSelectNext25Prospects}
                          sx={{
                            borderRadius: '12px',
                            borderColor: PALETTE.glassBorderStrong,
                            borderWidth: '1.5px',
                            color: PALETTE.ink,
                            bgcolor: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            px: 1.8,
                            py: 0.8,
                          }}
                        >
                          Select Next 25
                        </Button>
                        {selectedProspectIds.size > 0 && (
                          <Button
                            type="button"
                            variant="outlined"
                            size="small"
                            onClick={() => setSelectedProspectIds(new Set())}
                            sx={{
                              borderRadius: '12px',
                              borderColor: PALETTE.glassBorder,
                              borderWidth: '1.5px',
                              color: PALETTE.inkMuted,
                              bgcolor: '#FFFFFF',
                              fontFamily: FONT_BODY,
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              textTransform: 'none',
                              px: 1.5,
                              py: 0.8,
                            }}
                          >
                            Clear ({selectedProspectIds.size})
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outlined"
                          startIcon={<Eye size={15} />}
                          onClick={() => {
                            setSamplePreviewTab('prospect_apply');
                            setSamplePreviewOpen(true);
                          }}
                          sx={{
                            borderRadius: '12px',
                            borderColor: PALETTE.emeraldBorder,
                            borderWidth: '1.5px',
                            color: PALETTE.forest,
                            bgcolor: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            px: 1.8,
                            py: 0.8,
                          }}
                        >
                          Preview Apply Email
                        </Button>
                        <Button
                          type="button"
                          variant="contained"
                          disabled={sendingProspectBatch || selectedProspectIds.size === 0}
                          startIcon={
                            sendingProspectBatch ? <CircularProgress size={15} color="inherit" /> : <Send size={15} />
                          }
                          onClick={handleSendBatchProspectInvites}
                          sx={{
                            bgcolor: PALETTE.forest,
                            color: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.84rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            px: 2.2,
                            py: 0.9,
                            '&:hover': { bgcolor: PALETTE.emerald },
                          }}
                        >
                          {sendingProspectBatch
                            ? 'Sending Invites…'
                            : `Invite Selected to Apply (${selectedProspectIds.size})`}
                        </Button>
                      </Stack>

                      {prospectFeedback && (
                        <Alert
                          severity={prospectFeedback.type}
                          onClose={() => setProspectFeedback(null)}
                          sx={{ borderRadius: '12px' }}
                        >
                          {prospectFeedback.text}
                        </Alert>
                      )}
                    </Stack>
                  </Box>

                  {prospectsLoading && prospects.length === 0 ? (
                    <Box sx={{ py: 6, textAlign: 'center' }}>
                      <CircularProgress size={28} sx={{ color: PALETTE.emerald }} />
                      <Typography sx={{ mt: 1.5, fontSize: '0.88rem', color: PALETTE.inkMuted, fontWeight: 600 }}>
                        Loading Past Leads &amp; reconciling submitted applications…
                      </Typography>
                    </Box>
                  ) : filteredProspects.length === 0 ? (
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
                        No past leads match these filters.
                      </Typography>
                    </Box>
                  ) : (() => {
                    const renderProspectRow = (prospect: WriterProspectRecord) => {
                      const pMeta = PROSPECT_STATUS_META[prospect.status] || PROSPECT_STATUS_META.pending;
                      const selectable = isProspectSelectable(prospect);
                      const isChecked = selectedProspectIds.has(prospect.id);
                      const ageDisplay = formatProspectDecimalAge(
                        prospect.details?.ageOrDob,
                        prospect.submittedCsvAt
                      );
                      const dept =
                        prospect.details?.fieldOfStudy && prospect.details.fieldOfStudy !== '-'
                          ? prospect.details.fieldOfStudy
                          : '';
                      const normEmail = (prospect.email || '').trim().toLowerCase();
                      const attendedCall =
                        attendanceMatchSets.prospectIds.has(prospect.id) ||
                        (prospect.linkedApplicationId
                          ? attendanceMatchSets.appIds.has(prospect.linkedApplicationId)
                          : false) ||
                        (Boolean(normEmail) && attendanceMatchSets.emails.has(normEmail));
                      const waDigits = formatWhatsappWaMe(prospect.whatsappPhone);
                      const waApplyHref = waDigits
                        ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                            buildProspectApplyWhatsApp({
                              fullName: prospect.fullName,
                              sourceCsv: prospect.sourceCsv,
                              meetingLink: officeHourLink,
                              meetingTime: officeHourTime,
                            })
                          )}`
                        : null;
                      const readinessItems = [
                        { label: 'Relocate', val: prospect.relocateReady },
                        { label: 'Flatmate', val: prospect.flatmateReady },
                        { label: 'PC', val: prospect.computerReady },
                      ];

                      return (
                        <TableRow
                          key={prospect.id}
                          hover
                          selected={isChecked}
                          onClick={() => setInspectProspectId(prospect.id)}
                          sx={{
                            cursor: 'pointer',
                            opacity: prospect.status === 'archived' || prospect.status === 'opted_out' ? 0.72 : 1,
                          }}
                        >
                          <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              size="small"
                              disabled={!selectable}
                              checked={isChecked}
                              onChange={() => handleToggleProspectSelect(prospect.id)}
                              slotProps={{ input: { 'aria-label': `Select ${prospect.fullName}` } }}
                            />
                          </TableCell>
                          <TableCell sx={{ maxWidth: 225, wordBreak: 'break-word' }}>
                            <Typography sx={{ fontWeight: 700, fontSize: '0.84rem', color: PALETTE.ink }}>
                              {prospect.fullName}
                            </Typography>
                            <Typography sx={{ fontSize: '0.74rem', color: PALETTE.inkMuted }}>
                              {prospect.email}
                            </Typography>
                            <Typography sx={{ fontSize: '0.72rem', color: PALETTE.inkSubtle }}>
                              {prospect.whatsappPhone || 'No phone'}
                              {prospect.gender ? ` · ${prospect.gender}` : ''}
                              {prospect.roleOrTrack ? ` · ${prospect.roleOrTrack}` : ''}
                            </Typography>
                            {(prospect.details?.cgpa || ageDisplay) && (
                              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
                                {prospect.details?.cgpa && (
                                  <Chip
                                    label={`CGPA: ${prospect.details.cgpa}`}
                                    size="small"
                                    sx={{
                                      height: 19,
                                      fontSize: '0.66rem',
                                      fontWeight: 700,
                                      bgcolor: PALETTE.emeraldGlass,
                                      color: PALETTE.forest,
                                      border: `1px solid ${PALETTE.emeraldBorder}`,
                                    }}
                                  />
                                )}
                                {ageDisplay && (
                                  <Chip
                                    label={ageDisplay.label}
                                    size="small"
                                    sx={{
                                      height: 19,
                                      fontSize: '0.66rem',
                                      fontWeight: 700,
                                      bgcolor: ageDisplay.outOfRange
                                        ? 'rgba(220, 38, 38, 0.09)'
                                        : 'rgba(15, 23, 42, 0.06)',
                                      color: ageDisplay.outOfRange ? '#B91C1C' : PALETTE.inkMuted,
                                      border: ageDisplay.outOfRange
                                        ? '1px solid rgba(220, 38, 38, 0.30)'
                                        : 'none',
                                    }}
                                  />
                                )}
                              </Stack>
                            )}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={PROSPECT_SOURCE_LABELS[prospect.sourceCsv] || prospect.sourceCsv}
                              size="small"
                              sx={{
                                height: 22,
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                bgcolor:
                                  prospect.sourceCsv === 'creative_team'
                                    ? PALETTE.amberGlass
                                    : 'rgba(15, 23, 42, 0.06)',
                                color: prospect.sourceCsv === 'creative_team' ? '#92400E' : PALETTE.ink,
                                border: `1.5px solid ${
                                  prospect.sourceCsv === 'creative_team'
                                    ? PALETTE.amberBorder
                                    : PALETTE.glassBorder
                                }`,
                              }}
                            />
                            {prospect.submittedCsvAt && (
                              <Typography sx={{ fontSize: '0.7rem', color: PALETTE.inkSubtle, mt: 0.4 }}>
                                {prospect.submittedCsvAt}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ maxWidth: 185, wordBreak: 'break-word' }}>
                            <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: PALETTE.ink }}>
                              {prospect.universityOrCity || '—'}
                            </Typography>
                            {dept && (
                              <Typography sx={{ fontSize: '0.72rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                                {dept}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                              {readinessItems.map((item) => {
                                const isYes = isProspectReadyYes(item.val);
                                const isMaybe = /maybe/i.test(item.val || '');
                                return (
                                  <Tooltip key={item.label} title={`${item.label}: ${item.val || 'Not specified'}`}>
                                    <Chip
                                      label={`${item.label}: ${item.val ? (isYes ? 'Yes' : isMaybe ? 'Maybe' : 'No') : '—'}`}
                                      size="small"
                                      sx={{
                                        height: 21,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: isYes
                                          ? PALETTE.emeraldGlass
                                          : isMaybe
                                            ? PALETTE.amberGlass
                                            : 'rgba(100, 116, 139, 0.09)',
                                        color: isYes
                                          ? PALETTE.forest
                                          : isMaybe
                                            ? '#92400E'
                                            : PALETTE.inkSubtle,
                                        border: `1px solid ${
                                          isYes
                                            ? PALETTE.emeraldBorder
                                            : isMaybe
                                              ? PALETTE.amberBorder
                                              : PALETTE.glassBorder
                                        }`,
                                      }}
                                    />
                                  </Tooltip>
                                );
                              })}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Stack spacing={0.45} sx={{ alignItems: 'flex-start' }}>
                              {prospect.linkedAppState === 'completed' ? (
                                <Chip
                                  icon={<CheckCircle2 size={11} />}
                                  label="Completed App ✓"
                                  size="small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (prospect.linkedApplicationId) {
                                      handleJumpToApplication(prospect.linkedApplicationId, true);
                                    }
                                  }}
                                  sx={{
                                    height: 22,
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    bgcolor: PALETTE.emeraldGlass,
                                    color: PALETTE.forest,
                                    border: `1.5px solid ${PALETTE.emerald}`,
                                    cursor: prospect.linkedApplicationId ? 'pointer' : 'default',
                                  }}
                                />
                              ) : prospect.linkedAppState === 'draft' ? (
                                <>
                                  <Chip
                                    icon={<Clock size={11} />}
                                    label="Started Form (Draft)"
                                    size="small"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (prospect.linkedApplicationId) {
                                        handleJumpToApplication(prospect.linkedApplicationId, false);
                                      }
                                    }}
                                    sx={{
                                      height: 22,
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      bgcolor: 'rgba(217, 119, 6, 0.14)',
                                      color: '#92400E',
                                      border: '1.5px solid rgba(217, 119, 6, 0.40)',
                                      cursor: prospect.linkedApplicationId ? 'pointer' : 'default',
                                    }}
                                  />
                                  {prospect.linkedAppStageLabel && (
                                    <Typography sx={{ fontSize: '0.68rem', color: PALETTE.inkMuted }}>
                                      {prospect.linkedAppStageLabel}
                                    </Typography>
                                  )}
                                </>
                              ) : (
                                <Chip
                                  label={
                                    prospect.status === 'invited' && prospect.inviteCount > 1
                                      ? `${pMeta.label} (${prospect.inviteCount}×)`
                                      : pMeta.label
                                  }
                                  size="small"
                                  sx={{
                                    height: 22,
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    bgcolor: pMeta.bg,
                                    color: pMeta.color,
                                    border: `1.5px solid ${pMeta.border}`,
                                  }}
                                />
                              )}
                              {prospect.waSentAt && (
                                <Chip
                                  icon={<MessageCircle size={10} />}
                                  label="WA Sent ✓"
                                  size="small"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    bgcolor: PALETTE.emeraldGlass,
                                    color: PALETTE.forest,
                                    border: `1px solid ${PALETTE.emeraldBorder}`,
                                  }}
                                />
                              )}
                              {attendedCall && (
                                <Chip
                                  icon={<CalendarCheck size={10} />}
                                  label="Attended Call ✓"
                                  size="small"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    bgcolor: 'rgba(13, 148, 136, 0.14)',
                                    color: '#0F766E',
                                    border: '1px solid rgba(13, 148, 136, 0.35)',
                                  }}
                                />
                              )}
                              {prospect.inviteSentAt && (
                                <Typography sx={{ fontSize: '0.69rem', color: PALETTE.inkSubtle, whiteSpace: 'nowrap' }}>
                                  {formatDateTime(prospect.inviteSentAt)}
                                </Typography>
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'nowrap' }}>
                              {waApplyHref && prospect.status !== 'archived' && prospect.status !== 'opted_out' && (
                                <Button
                                  component="a"
                                  href={waApplyHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  size="small"
                                  variant={prospect.waSentAt ? 'outlined' : 'contained'}
                                  startIcon={prospect.waSentAt ? <CheckCircle2 size={13} /> : <MessageCircle size={13} />}
                                  onClick={() => handleProspectWhatsAppClick(prospect)}
                                  sx={{
                                    ...(prospect.waSentAt
                                      ? {
                                          bgcolor: PALETTE.emeraldGlass,
                                          borderColor: PALETTE.emeraldBorder,
                                          borderWidth: '1.5px',
                                          color: PALETTE.forest,
                                        }
                                      : {
                                          bgcolor: PALETTE.emerald,
                                          color: '#FFFFFF',
                                          '&:hover': { bgcolor: PALETTE.forest },
                                        }),
                                    borderRadius: '9px',
                                    fontWeight: 700,
                                    fontSize: '0.73rem',
                                    textTransform: 'none',
                                    whiteSpace: 'nowrap',
                                    px: 1.1,
                                  }}
                                >
                                  {prospect.waSentAt ? 'WA Sent ✓' : 'WhatsApp'}
                                </Button>
                              )}
                              {prospect.status === 'archived' ? (
                                <Button
                                  type="button"
                                  size="small"
                                  variant="outlined"
                                  disabled={prospectActionId === prospect.id}
                                  startIcon={
                                    prospectActionId === prospect.id ? (
                                      <CircularProgress size={12} color="inherit" />
                                    ) : (
                                      <ArchiveRestore size={13} />
                                    )
                                  }
                                  onClick={() => handleUnarchiveProspect(prospect)}
                                  sx={{
                                    borderRadius: '9px',
                                    borderColor: PALETTE.emeraldBorder,
                                    borderWidth: '1.5px',
                                    color: PALETTE.forest,
                                    fontWeight: 700,
                                    fontSize: '0.73rem',
                                    textTransform: 'none',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  Unarchive
                                </Button>
                              ) : (
                                prospect.status !== 'opted_out' && (
                                  <Button
                                    type="button"
                                    size="small"
                                    variant="outlined"
                                    disabled={prospectActionId === prospect.id}
                                    startIcon={
                                      prospectActionId === prospect.id ? (
                                        <CircularProgress size={12} color="inherit" />
                                      ) : (
                                        <Archive size={13} />
                                      )
                                    }
                                    onClick={() => handleArchiveProspect(prospect)}
                                    sx={{
                                      borderRadius: '9px',
                                      borderColor: PALETTE.glassBorderStrong,
                                      borderWidth: '1.5px',
                                      color: PALETTE.inkMuted,
                                      fontWeight: 700,
                                      fontSize: '0.73rem',
                                      textTransform: 'none',
                                      whiteSpace: 'nowrap',
                                      '&:hover': { bgcolor: 'rgba(100, 116, 139, 0.08)', borderColor: '#475569' },
                                    }}
                                  >
                                    Archive
                                  </Button>
                                )
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    };

                    const prospectTableHeaders = [
                      'Name & Contact',
                      'Source CSV',
                      'School / Department',
                      'Readiness (Relocate · Flat · PC)',
                      'Funnel Status',
                      'Actions',
                    ];

                    return (
                      <Stack spacing={3}>
                        {/* TOP TABLE: READY TO CONTACT (NOT MESSAGED YET) */}
                        <Box>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap' }}
                          >
                            <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '0.96rem', color: PALETTE.ink }}>
                              Ready to Contact &mdash; Not Yet Messaged ({unmessagedProspects.length})
                            </Typography>
                            <Typography sx={{ fontSize: '0.76rem', color: PALETTE.inkMuted }}>
                              Tap any row to inspect full previous answers, CGPA &amp; writing sample
                            </Typography>
                          </Stack>
                          {unmessagedProspects.length === 0 ? (
                            <Box
                              sx={{
                                py: 3.5,
                                textAlign: 'center',
                                borderRadius: '14px',
                                bgcolor: 'rgba(248, 250, 252, 0.8)',
                                border: `1.5px solid ${PALETTE.glassBorder}`,
                              }}
                            >
                              <Typography sx={{ fontSize: '0.86rem', color: PALETTE.inkMuted, fontWeight: 600 }}>
                                Everyone matching these filters has already been messaged (see below).
                              </Typography>
                            </Box>
                          ) : (
                            <TableContainer
                              sx={{
                                borderRadius: '16px',
                                border: `1.5px solid ${PALETTE.glassBorder}`,
                                bgcolor: '#FFFFFF',
                                '& .MuiTableCell-root': { px: 1.15, py: 1.05 },
                              }}
                            >
                              <Table size="small">
                                <TableHead>
                                  <TableRow sx={{ bgcolor: 'rgba(6, 78, 59, 0.04)' }}>
                                    <TableCell padding="checkbox" sx={{ py: 1.3 }}>
                                      <Checkbox
                                        size="small"
                                        indeterminate={
                                          selectableFilteredProspects.some((p) => selectedProspectIds.has(p.id)) &&
                                          !selectableFilteredProspects.every((p) => selectedProspectIds.has(p.id))
                                        }
                                        checked={
                                          selectableFilteredProspects.length > 0 &&
                                          selectableFilteredProspects.every((p) => selectedProspectIds.has(p.id))
                                        }
                                        onChange={handleToggleSelectAllVisibleProspects}
                                        slotProps={{ input: { 'aria-label': 'Select all visible unmessaged leads' } }}
                                      />
                                    </TableCell>
                                    {prospectTableHeaders.map((col) => (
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
                                <TableBody>{unmessagedProspects.map(renderProspectRow)}</TableBody>
                              </Table>
                            </TableContainer>
                          )}
                        </Box>

                        {/* BOTTOM TABLE: ALREADY MESSAGED & CONVERTED */}
                        {messagedProspects.length > 0 && (
                          <Box>
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap' }}
                            >
                              <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '0.96rem', color: PALETTE.inkMuted }}>
                                Already Messaged &amp; Converted ({messagedProspects.length})
                              </Typography>
                              <Typography sx={{ fontSize: '0.76rem', color: PALETTE.inkSubtle }}>
                                Emailed, WhatsApped, Started Form, Completed App, or Archived
                              </Typography>
                            </Stack>
                            <TableContainer
                              sx={{
                                borderRadius: '16px',
                                border: `1.5px solid ${PALETTE.glassBorder}`,
                                bgcolor: '#FAFBFC',
                                '& .MuiTableCell-root': { px: 1.15, py: 1.05 },
                              }}
                            >
                              <Table size="small">
                                <TableHead>
                                  <TableRow sx={{ bgcolor: 'rgba(15, 23, 42, 0.04)' }}>
                                    <TableCell padding="checkbox" sx={{ py: 1.3 }} />
                                    {prospectTableHeaders.map((col) => (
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
                                <TableBody>{messagedProspects.map(renderProspectRow)}</TableBody>
                              </Table>
                            </TableContainer>
                          </Box>
                        )}
                      </Stack>
                    );
                  })()}
                </Box>
              )}

              {/* TAB 5: CALL ATTENDANCE (GUEST CHECK-INS) */}
              {activeTab === 'attendance' && (
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box
                    sx={{
                      p: 2.25,
                      mb: 2.25,
                      borderRadius: '16px',
                      bgcolor: 'rgba(13, 148, 136, 0.06)',
                      border: '1.5px solid rgba(13, 148, 136, 0.28)',
                    }}
                  >
                    <Stack spacing={1.5}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={1.25}
                        sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
                      >
                        <Box>
                          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.02rem', color: PALETTE.ink }}>
                            Live Call Guest Attendance
                          </Typography>
                          <Typography sx={{ fontSize: '0.83rem', color: PALETTE.inkMuted, mt: 0.25 }}>
                            Drop{' '}
                            <strong>{WRITER_CALL_CHECKIN_URL}</strong> in Google Meet chat during every call. Guests check in with one tap and automatically link to their application or Past Lead profile.
                          </Typography>
                        </Box>
                        <Button
                          type="button"
                          variant="contained"
                          size="small"
                          startIcon={copiedCheckInLink ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                          onClick={handleCopyCheckInLink}
                          sx={{
                            borderRadius: '11px',
                            bgcolor: PALETTE.forest,
                            color: '#FFFFFF',
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                            whiteSpace: 'nowrap',
                            px: 1.8,
                            py: 0.85,
                            '&:hover': { bgcolor: PALETTE.emerald },
                          }}
                        >
                          {copiedCheckInLink ? 'Check-In Link Copied ✓' : 'Copy Check-In Link'}
                        </Button>
                      </Stack>

                      <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                        <Chip
                          label={`All Sessions (${attendances.length})`}
                          size="small"
                          clickable
                          onClick={() => setAttendanceSessionFilter('all')}
                          sx={{
                            fontWeight: 700,
                            bgcolor: attendanceSessionFilter === 'all' ? PALETTE.forest : '#FFFFFF',
                            color: attendanceSessionFilter === 'all' ? '#FFFFFF' : PALETTE.inkMuted,
                            border: `1.5px solid ${attendanceSessionFilter === 'all' ? PALETTE.forest : PALETTE.glassBorder}`,
                          }}
                        />
                        {attendanceSessions.map((sess) => {
                          const active = attendanceSessionFilter === sess.sessionKey;
                          return (
                            <Chip
                              key={sess.sessionKey}
                              label={`${sess.sessionKey} (${sess.count})`}
                              size="small"
                              clickable
                              onClick={() => setAttendanceSessionFilter(sess.sessionKey)}
                              sx={{
                                fontWeight: 700,
                                bgcolor: active ? 'rgba(13, 148, 136, 0.16)' : '#FFFFFF',
                                color: active ? '#0F766E' : PALETTE.inkMuted,
                                border: `1.5px solid ${active ? 'rgba(13, 148, 136, 0.45)' : PALETTE.glassBorder}`,
                              }}
                            />
                          );
                        })}
                        <TextField
                          size="small"
                          placeholder="Search guest name, email, or note..."
                          value={attendanceSearch}
                          onChange={(e) => setAttendanceSearch(e.target.value)}
                          sx={{ ml: { sm: 'auto' }, minWidth: { xs: '100%', sm: 260 } }}
                          slotProps={{
                            input: {
                              sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' },
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Search size={15} color={PALETTE.inkSubtle} />
                                </InputAdornment>
                              ),
                            },
                          }}
                        />
                      </Stack>
                    </Stack>
                  </Box>

                  {attendancesLoading && attendances.length === 0 ? (
                    <Box sx={{ py: 6, textAlign: 'center' }}>
                      <CircularProgress size={28} sx={{ color: PALETTE.emerald }} />
                    </Box>
                  ) : filteredAttendances.length === 0 ? (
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
                        No call check-ins recorded yet. Share {WRITER_CALL_CHECKIN_URL} during your next call!
                      </Typography>
                    </Box>
                  ) : (
                    <TableContainer
                      sx={{
                        borderRadius: '16px',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                        bgcolor: '#FFFFFF',
                        '& .MuiTableCell-root': { px: 1.25, py: 1.1 },
                      }}
                    >
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ bgcolor: 'rgba(13, 148, 136, 0.05)' }}>
                            {['Guest', 'WhatsApp', 'Session', 'Pipeline Status', 'Question / Note', 'Checked In'].map((col) => (
                              <TableCell
                                key={col}
                                sx={{
                                  fontFamily: FONT_BODY,
                                  fontWeight: 800,
                                  fontSize: '0.76rem',
                                  color: PALETTE.inkMuted,
                                  py: 1.4,
                                }}
                              >
                                {col}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredAttendances.map((row) => {
                            const waDigits = formatWhatsappWaMe(row.whatsappPhone);
                            const waHref = waDigits
                              ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                                  `Hi ${row.fullName.split(' ')[0]}, thanks for joining today's FoodNerve Writers Q&A call! Let me know if you have any follow-up questions.`
                                )}`
                              : null;

                            return (
                              <TableRow key={row.id} hover>
                                <TableCell>
                                  <Typography sx={{ fontWeight: 700, fontSize: '0.84rem', color: PALETTE.ink }}>
                                    {row.fullName}
                                  </Typography>
                                  <Typography sx={{ fontSize: '0.74rem', color: PALETTE.inkMuted }}>
                                    {row.email}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  {waHref ? (
                                    <Button
                                      component="a"
                                      href={waHref}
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
                                        fontSize: '0.73rem',
                                        textTransform: 'none',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {row.whatsappPhone}
                                    </Button>
                                  ) : (
                                    <Typography sx={{ fontSize: '0.78rem', color: PALETTE.inkSubtle }}>—</Typography>
                                  )}
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.78rem', color: PALETTE.ink, whiteSpace: 'nowrap' }}>
                                  {row.sessionKey}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={row.pipelineLabel}
                                    size="small"
                                    clickable={Boolean(row.linkedApplicationId || row.linkedProspectId)}
                                    onClick={() => {
                                      if (row.linkedApplicationId) {
                                        handleJumpToApplication(
                                          row.linkedApplicationId,
                                          row.pipelineStage === 'completed'
                                        );
                                      } else if (row.linkedProspectId) {
                                        setActiveTab('prospects');
                                        setInspectProspectId(row.linkedProspectId);
                                      }
                                    }}
                                    sx={{
                                      height: 22,
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      bgcolor:
                                        row.pipelineStage === 'completed'
                                          ? PALETTE.emeraldGlass
                                          : row.pipelineStage === 'draft'
                                            ? 'rgba(217, 119, 6, 0.14)'
                                            : row.pipelineStage === 'past_lead'
                                              ? 'rgba(99, 102, 241, 0.11)'
                                              : 'rgba(100, 116, 139, 0.10)',
                                      color:
                                        row.pipelineStage === 'completed'
                                          ? PALETTE.forest
                                          : row.pipelineStage === 'draft'
                                            ? '#92400E'
                                            : row.pipelineStage === 'past_lead'
                                              ? '#4338CA'
                                              : PALETTE.inkMuted,
                                      border: `1.5px solid ${
                                        row.pipelineStage === 'completed'
                                          ? PALETTE.emeraldBorder
                                          : row.pipelineStage === 'draft'
                                            ? 'rgba(217, 119, 6, 0.35)'
                                            : row.pipelineStage === 'past_lead'
                                              ? 'rgba(99, 102, 241, 0.30)'
                                              : PALETTE.glassBorder
                                      }`,
                                    }}
                                  />
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.8rem', color: PALETTE.ink, maxWidth: 260, wordBreak: 'break-word' }}>
                                  {row.note || '—'}
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.76rem', color: PALETTE.inkMuted, whiteSpace: 'nowrap' }}>
                                  {formatDateTime(row.checkedInAt)}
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

      {/* Quick-Reason Archive Menu */}
      <Menu
        anchorEl={archiveMenuAnchor}
        open={Boolean(archiveMenuAnchor && archiveMenuApp)}
        onClose={closeArchiveMenu}
        slotProps={{
          paper: {
            sx: {
              borderRadius: '14px',
              border: `1.5px solid ${PALETTE.glassBorderStrong}`,
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
              minWidth: 250,
              mt: 0.5,
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: `1px solid ${PALETTE.glassBorder}` }}>
          <Typography sx={{ fontSize: '0.73rem', fontWeight: 800, color: PALETTE.inkSubtle, textTransform: 'uppercase' }}>
            Archive Reason
          </Typography>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: PALETTE.ink }}>
            {archiveMenuApp?.fullName || 'Selected Draft'}
          </Typography>
        </Box>
        {WRITER_ARCHIVE_REASON_OPTIONS.map((reason) => (
          <MenuItem
            key={reason}
            onClick={() => {
              if (archiveMenuApp) {
                void handleArchiveDraft(archiveMenuApp, reason);
              }
            }}
            sx={{
              fontFamily: FONT_BODY,
              fontSize: '0.85rem',
              fontWeight: 600,
              py: 1.1,
              color: PALETTE.ink,
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.05)' },
            }}
          >
            {reason}
          </MenuItem>
        ))}
      </Menu>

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
            <Tab
              value="office_hour"
              label={`${nextOfficeHourSession.shortDateLabel} ${nextOfficeHourSession.shortTimeLabel}: Next Call Q&A`}
            />
            <Tab value="prospect_apply" label="Past Leads: Apply + Live Q&A" />
            <Tab value="completed_standard" label="Completed: Standard Invite" />
            <Tab value="completed_ai" label="Completed: Custom / AI-Note" />
          </Tabs>

          {samplePreviewTab === 'prospect_apply' && (
            <Alert
              severity="info"
              sx={{ mb: 1.75, borderRadius: '12px', fontSize: '0.83rem', fontWeight: 600 }}
            >
              Primary CTA: {PAST_LEAD_APPLY_URL} &bull; Secondary dynamic Q&amp;A call: {officeHourTime} ({officeHourLink}) &bull; Includes 1-tap unsubscribe footer.
            </Alert>
          )}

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

      {/* Past Lead Full Details Dialog (Tap any row in Past Leads) */}
      <Dialog
        open={Boolean(inspectProspect)}
        onClose={() => setInspectProspectId(null)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '20px',
              bgcolor: '#FAFDFB',
              border: `1.5px solid ${PALETTE.emeraldBorder}`,
            },
          },
        }}
      >
        {inspectProspect && (() => {
          const pMeta = PROSPECT_STATUS_META[inspectProspect.status] || PROSPECT_STATUS_META.pending;
          const d = inspectProspect.details;
          const canSelect = isProspectSelectable(inspectProspect);
          const isPicked = selectedProspectIds.has(inspectProspect.id);
          const waDigits = formatWhatsappWaMe(inspectProspect.whatsappPhone);
          const waHref = waDigits
            ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                buildProspectApplyWhatsApp({
                  fullName: inspectProspect.fullName,
                  sourceCsv: inspectProspect.sourceCsv,
                  meetingLink: officeHourLink,
                  meetingTime: officeHourTime,
                })
              )}`
            : null;
          const linkButtons = [
            d?.videoUrl && /^https?:\/\//i.test(d.videoUrl) ? { label: 'Open 10s Video', url: d.videoUrl } : null,
            d?.proofUrl && /^https?:\/\//i.test(d.proofUrl) ? { label: 'Open Age Proof', url: d.proofUrl } : null,
            d?.portfolioUrl && /^https?:\/\//i.test(d.portfolioUrl)
              ? { label: 'Open Sample / Portfolio', url: d.portfolioUrl }
              : null,
          ].filter((x): x is { label: string; url: string } => Boolean(x));

          return (
            <>
              <DialogTitle sx={{ pb: 1.25 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <Box>
                    <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.15rem', color: PALETTE.ink }}>
                      {inspectProspect.fullName}
                    </Typography>
                    <Typography sx={{ fontSize: '0.82rem', color: PALETTE.inkMuted }}>
                      {inspectProspect.email}
                      {inspectProspect.whatsappPhone ? ` · ${inspectProspect.whatsappPhone}` : ''}
                      {inspectProspect.gender ? ` · ${inspectProspect.gender}` : ''}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
                    <Chip
                      label={PROSPECT_SOURCE_LABELS[inspectProspect.sourceCsv] || inspectProspect.sourceCsv}
                      size="small"
                      sx={{ fontWeight: 700, fontSize: '0.73rem', bgcolor: 'rgba(15, 23, 42, 0.06)' }}
                    />
                    <Chip
                      label={pMeta.label}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.73rem',
                        bgcolor: pMeta.bg,
                        color: pMeta.color,
                        border: `1.5px solid ${pMeta.border}`,
                      }}
                    />
                  </Stack>
                </Stack>
              </DialogTitle>

              <DialogContent dividers sx={{ bgcolor: '#F8FAF8' }}>
                <Stack spacing={2}>
                  {/* Key Screening Highlights */}
                  <Grid container spacing={1.25}>
                    {[
                      { label: 'Last GPA / CGPA', val: d?.cgpa || 'Not given' },
                      {
                        label: 'Current Age',
                        val: (() => {
                          const ageInfo = formatProspectDecimalAge(d?.ageOrDob, inspectProspect.submittedCsvAt);
                          if (!ageInfo) return 'Not given';
                          return d?.ageOrDob && d.ageOrDob !== ageInfo.label
                            ? `${ageInfo.label} (Recorded: ${d.ageOrDob})`
                            : ageInfo.label;
                        })(),
                      },
                      { label: 'School / City', val: inspectProspect.universityOrCity || 'Not given' },
                      { label: 'Department / Course', val: d?.fieldOfStudy || inspectProspect.roleOrTrack || 'Not given' },
                      { label: 'Level / Status', val: d?.academicLevel || 'Not given' },
                      { label: 'Collaboration', val: d?.collaboration || 'Not given' },
                      { label: 'Relocate · Flatmate · PC', val: `${inspectProspect.relocateReady || '—'} · ${inspectProspect.flatmateReady || '—'} · ${inspectProspect.computerReady || '—'}` },
                      { label: 'Start / Applied Date', val: [d?.availableStart, inspectProspect.submittedCsvAt].filter(Boolean).join(' · ') || '—' },
                    ].map((item) => (
                      <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                        <Box
                          sx={{
                            p: 1.35,
                            borderRadius: '12px',
                            bgcolor: '#FFFFFF',
                            border: `1.5px solid ${PALETTE.glassBorder}`,
                            height: '100%',
                          }}
                        >
                          <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: PALETTE.inkSubtle, textTransform: 'uppercase' }}>
                            {item.label}
                          </Typography>
                          <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: PALETTE.ink, mt: 0.25, wordBreak: 'break-word' }}>
                            {item.val}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>

                  {/* Writing Sample */}
                  {d?.writingSample && (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: '14px',
                        bgcolor: '#FFFFFF',
                        border: `1.5px solid ${PALETTE.emeraldBorder}`,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: PALETTE.forest, textTransform: 'uppercase', mb: 0.5 }}>
                        Previous Writing Sample{d.writingPrompt ? ` — ${d.writingPrompt}` : ''}
                      </Typography>
                      <Typography sx={{ fontSize: '0.9rem', color: PALETTE.ink, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                        {d.writingSample}
                      </Typography>
                    </Box>
                  )}

                  {/* Uploaded Video / Proof / Portfolio Links */}
                  {linkButtons.length > 0 && (
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      {linkButtons.map((btn) => (
                        <Button
                          key={btn.label}
                          component="a"
                          href={btn.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          variant="outlined"
                          startIcon={<ExternalLink size={14} />}
                          sx={{
                            borderRadius: '10px',
                            borderColor: PALETTE.emeraldBorder,
                            borderWidth: '1.5px',
                            color: PALETTE.forest,
                            bgcolor: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                          }}
                        >
                          {btn.label}
                        </Button>
                      ))}
                    </Stack>
                  )}

                  {/* Every Captured CSV Response */}
                  {d?.allResponses && d.allResponses.length > 0 && (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: '14px',
                        bgcolor: '#FFFFFF',
                        border: `1.5px solid ${PALETTE.glassBorder}`,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: PALETTE.inkMuted, textTransform: 'uppercase', mb: 1.25 }}>
                        All Captured Form Responses ({d.allResponses.length} fields)
                      </Typography>
                      <Stack spacing={1.15}>
                        {d.allResponses.map((entry, idx) => {
                          const isUrl = /^https?:\/\//i.test(entry.value);
                          return (
                            <Box
                              key={`${entry.label}-${idx}`}
                              sx={{
                                pb: 1,
                                borderBottom: idx < d.allResponses.length - 1 ? `1px solid ${PALETTE.glassBorder}` : 'none',
                              }}
                            >
                              <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: PALETTE.inkMuted }}>
                                {entry.label}
                              </Typography>
                              {isUrl ? (
                                <Typography
                                  component="a"
                                  href={entry.value}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  sx={{
                                    display: 'inline-block',
                                    mt: 0.25,
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    color: PALETTE.forest,
                                    wordBreak: 'break-all',
                                  }}
                                >
                                  {entry.value}
                                </Typography>
                              ) : (
                                <Typography sx={{ fontSize: '0.85rem', color: PALETTE.ink, mt: 0.2, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                  {entry.value}
                                </Typography>
                              )}
                            </Box>
                          );
                        })}
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </DialogContent>

              <DialogActions sx={{ px: 2.5, py: 1.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {inspectProspect.linkedApplicationId && (
                    <Button
                      type="button"
                      variant="contained"
                      startIcon={<ExternalLink size={15} />}
                      onClick={() =>
                        handleJumpToApplication(
                          inspectProspect.linkedApplicationId!,
                          inspectProspect.linkedAppState === 'completed'
                        )
                      }
                      sx={{
                        borderRadius: '10px',
                        bgcolor: PALETTE.forest,
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        textTransform: 'none',
                        '&:hover': { bgcolor: PALETTE.emerald },
                      }}
                    >
                      {inspectProspect.linkedAppState === 'completed'
                        ? 'Open Completed Application'
                        : 'Open Incomplete Draft'}
                    </Button>
                  )}
                  {canSelect && (
                    <Button
                      type="button"
                      variant={isPicked ? 'contained' : 'outlined'}
                      startIcon={isPicked ? <CheckCircle2 size={15} /> : <Check size={15} />}
                      onClick={() => handleToggleProspectSelect(inspectProspect.id)}
                      sx={{
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        textTransform: 'none',
                        ...(isPicked
                          ? { bgcolor: PALETTE.forest, color: '#FFFFFF', '&:hover': { bgcolor: PALETTE.emerald } }
                          : { borderColor: PALETTE.emeraldBorder, borderWidth: '1.5px', color: PALETTE.forest }),
                      }}
                    >
                      {isPicked ? 'Selected for Email Batch ✓' : 'Select for Email Batch'}
                    </Button>
                  )}
                  {waHref && inspectProspect.status !== 'archived' && inspectProspect.status !== 'opted_out' && (
                    <Button
                      component="a"
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="contained"
                      startIcon={<MessageCircle size={15} />}
                      onClick={() => handleProspectWhatsAppClick(inspectProspect)}
                      sx={{
                        bgcolor: PALETTE.emerald,
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        textTransform: 'none',
                        '&:hover': { bgcolor: PALETTE.forest },
                      }}
                    >
                      {inspectProspect.waSentAt ? 'WA Sent ✓ (Resend)' : 'WhatsApp'}
                    </Button>
                  )}
                  {inspectProspect.status === 'archived' ? (
                    <Button
                      type="button"
                      variant="outlined"
                      disabled={prospectActionId === inspectProspect.id}
                      startIcon={<ArchiveRestore size={15} />}
                      onClick={() => handleUnarchiveProspect(inspectProspect)}
                      sx={{
                        borderRadius: '10px',
                        borderColor: PALETTE.emeraldBorder,
                        borderWidth: '1.5px',
                        color: PALETTE.forest,
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        textTransform: 'none',
                      }}
                    >
                      Unarchive
                    </Button>
                  ) : (
                    inspectProspect.status !== 'opted_out' && (
                      <Button
                        type="button"
                        variant="outlined"
                        disabled={prospectActionId === inspectProspect.id}
                        startIcon={<Archive size={15} />}
                        onClick={() => handleArchiveProspect(inspectProspect)}
                        sx={{
                          borderRadius: '10px',
                          borderColor: PALETTE.glassBorderStrong,
                          borderWidth: '1.5px',
                          color: PALETTE.inkMuted,
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textTransform: 'none',
                        }}
                      >
                        Archive
                      </Button>
                    )
                  )}
                </Stack>
                <Button
                  type="button"
                  variant="text"
                  onClick={() => setInspectProspectId(null)}
                  sx={{ fontWeight: 700, color: PALETTE.inkMuted, textTransform: 'none' }}
                >
                  Close
                </Button>
              </DialogActions>
            </>
          );
        })()}
      </Dialog>

      {/* Contributor Account & Onboarding Invite Dialog */}
      <Dialog
        open={contribModalOpen}
        onClose={() => {
          if (!contribSaving) setContribModalOpen(false);
        }}
        fullWidth
        maxWidth="sm"
        slotProps={{
          backdrop: {
            sx: {
              backgroundColor: 'rgba(15, 23, 42, 0.52)',
              backdropFilter: 'blur(3px)',
            },
          },
          paper: {
            sx: {
              borderRadius: '20px',
              bgcolor: '#FFFFFF',
              backgroundColor: '#FFFFFF',
              backgroundImage: 'none',
              backdropFilter: 'none',
              opacity: 1,
              color: PALETTE.ink,
              border: `1.5px solid ${PALETTE.glassBorder}`,
              boxShadow: '0 24px 64px rgba(15, 23, 42, 0.24)',
              overflow: 'hidden',
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: '#FFFFFF',
            backgroundImage: 'none',
            pb: 1.25,
            borderBottom: `1px solid ${PALETTE.glassBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 800,
                fontSize: '1.1rem',
                color: PALETTE.ink,
              }}
            >
              {contribTargetApp
                ? contribTargetApp.contributorOnboarding
                  ? 'Manage Contributor Invite'
                  : 'Account & Onboarding Invite'
                : 'Manual Contributor Invite'}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: PALETTE.inkMuted, mt: 0.25 }}>
              Pick work mode and pay plan. Share the private link by email or WhatsApp.
            </Typography>
          </Box>
          <IconButton
            aria-label="Close invite dialog"
            onClick={() => setContribModalOpen(false)}
            disabled={contribSaving}
            sx={{ color: PALETTE.inkSubtle }}
          >
            <X size={18} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ bgcolor: '#FFFFFF', backgroundImage: 'none', pt: 2.25, pb: 2 }}>
          <Stack spacing={2}>
            {contribTargetApp ? (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: '14px',
                  bgcolor: 'rgba(248, 250, 252, 0.95)',
                  border: `1.5px solid ${PALETTE.glassBorder}`,
                }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}
                >
                  <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.96rem', color: PALETTE.ink }}>
                    {contribTargetApp.fullName || 'Applicant'}
                  </Typography>
                  {(() => {
                    const obMeta = getContributorChipMeta(contribTargetApp.contributorOnboarding);
                    return (
                      <Chip
                        label={obMeta.label}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          bgcolor: obMeta.bg,
                          color: obMeta.color,
                          border: `1.5px solid ${obMeta.border}`,
                        }}
                      />
                    );
                  })()}
                </Stack>
                <Typography sx={{ fontSize: '0.82rem', color: PALETTE.inkMuted }}>
                  Email: {contribTargetApp.email || 'Missing'}
                </Typography>
                <Typography sx={{ fontSize: '0.82rem', color: PALETTE.inkMuted }}>
                  WhatsApp: {contribTargetApp.whatsappPhone || 'Missing'}
                </Typography>
                {(!contribTargetApp.fullName?.trim() ||
                  !contribTargetApp.email?.trim() ||
                  !contribTargetApp.whatsappPhone?.trim()) && (
                  <Stack spacing={1.25} sx={{ mt: 1.5 }}>
                    {!contribTargetApp.fullName?.trim() && (
                      <TextField
                        fullWidth
                        size="small"
                        label="Full Name"
                        value={contribFullName}
                        onChange={(e) => setContribFullName(e.target.value)}
                        slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                      />
                    )}
                    {!contribTargetApp.email?.trim() && (
                      <TextField
                        fullWidth
                        size="small"
                        type="email"
                        label="Email Address"
                        value={contribEmail}
                        onChange={(e) => setContribEmail(e.target.value)}
                        slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                      />
                    )}
                    {!contribTargetApp.whatsappPhone?.trim() && (
                      <TextField
                        fullWidth
                        size="small"
                        label="WhatsApp Phone"
                        placeholder="08012345678"
                        value={contribPhone}
                        onChange={(e) => setContribPhone(e.target.value)}
                        slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                      />
                    )}
                  </Stack>
                )}
              </Box>
            ) : (
              <Stack spacing={1.5}>
                <TextField
                  fullWidth
                  size="small"
                  required
                  label="Full Name"
                  placeholder="Ada Obi"
                  value={contribFullName}
                  onChange={(e) => setContribFullName(e.target.value)}
                  slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                />
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      required
                      type="email"
                      label="Email Address"
                      placeholder="ada@example.com"
                      value={contribEmail}
                      onChange={(e) => setContribEmail(e.target.value)}
                      slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="WhatsApp Phone"
                      placeholder="08012345678"
                      value={contribPhone}
                      onChange={(e) => setContribPhone(e.target.value)}
                      slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
                    />
                  </Grid>
                </Grid>
              </Stack>
            )}

            <Box>
              <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: PALETTE.ink, mb: 0.85 }}>
                Work Mode
              </Typography>
              <Grid container spacing={1.25}>
                {WORK_MODE_OPTIONS.map((opt) => {
                  const selected = contribWorkMode === opt.value;
                  return (
                    <Grid key={opt.value} size={{ xs: 12, sm: 6 }}>
                      <Box
                        role="button"
                        tabIndex={0}
                        onClick={() => handleContribWorkModeChange(opt.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleContribWorkModeChange(opt.value);
                          }
                        }}
                        sx={{
                          p: 1.5,
                          borderRadius: '14px',
                          cursor: 'pointer',
                          bgcolor: selected ? PALETTE.emeraldGlass : '#FFFFFF',
                          border: `1.5px solid ${selected ? PALETTE.emerald : PALETTE.glassBorderStrong}`,
                          transition: 'all 140ms ease',
                          '&:hover': { borderColor: PALETTE.emerald },
                        }}
                      >
                        <Typography sx={{ fontSize: '0.86rem', fontWeight: 700, color: selected ? PALETTE.forest : PALETTE.ink }}>
                          {opt.label}
                        </Typography>
                        <Typography sx={{ fontSize: '0.76rem', color: PALETTE.inkMuted, mt: 0.3 }}>
                          {opt.description}
                        </Typography>
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            <TextField
              select
              fullWidth
              size="small"
              label="Payout Mode"
              value={contribPayoutMode}
              onChange={(e) => handleContribPayoutModeChange(e.target.value as ContributorPayoutMode)}
              slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
            >
              {PAYOUT_MODE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label} ({opt.description})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              size="small"
              label="Rate / Stipend Note"
              placeholder={
                contribPayoutMode === 'volunteer'
                  ? 'Optional note'
                  : contribWorkMode === 'on_site' && contribPayoutMode === 'weekly_stipend'
                    ? '₦25,000/week'
                    : 'e.g. ₦10,000/approved dossier'
              }
              helperText={
                contribWorkMode === 'on_site' && contribPayoutMode === 'weekly_stipend'
                  ? 'Pre-filled for on-site weekly pay. Edit it if needed.'
                  : 'Shown in the invite email and WhatsApp message.'
              }
              value={contribRateNote}
              onChange={(e) => {
                setContribRateNote(e.target.value);
                setContribRateNoteCustom(e.target.value.trim().length > 0);
              }}
              slotProps={{ input: { sx: { borderRadius: '12px', bgcolor: '#FFFFFF', fontSize: '16px' } } }}
            />

            {contribFeedback && (
              <Alert
                severity={contribFeedback.type}
                onClose={() => setContribFeedback(null)}
                sx={{ borderRadius: '12px', fontSize: '0.84rem' }}
              >
                {contribFeedback.text}
              </Alert>
            )}

            {contribInviteUrl && (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: '14px',
                  bgcolor: 'rgba(16, 185, 129, 0.06)',
                  border: `1.5px solid ${PALETTE.emeraldBorder}`,
                }}
              >
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: PALETTE.forest, mb: 0.75 }}>
                  Personal Onboarding Link
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  value={contribInviteUrl}
                  slotProps={{
                    input: {
                      readOnly: true,
                      sx: { borderRadius: '10px', bgcolor: '#FFFFFF', fontSize: '0.8rem' },
                    },
                  }}
                />
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 1.25 }}>
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    startIcon={contribCopied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                    onClick={handleCopyContributorLink}
                    sx={{
                      borderRadius: '10px',
                      borderColor: PALETTE.emeraldBorder,
                      borderWidth: '1.5px',
                      bgcolor: contribCopied ? PALETTE.emeraldGlass : '#FFFFFF',
                      color: PALETTE.forest,
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      textTransform: 'none',
                    }}
                  >
                    {contribCopied ? 'Link Copied' : 'Copy Onboarding Link'}
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="contained"
                    startIcon={<MessageCircle size={14} />}
                    onClick={handleOpenContributorWhatsApp}
                    sx={{
                      borderRadius: '10px',
                      bgcolor: PALETTE.emerald,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      textTransform: 'none',
                      '&:hover': { bgcolor: PALETTE.forest },
                    }}
                  >
                    Open WhatsApp Invite
                  </Button>
                </Stack>
                {(contribEmailSentAt || contribWaSentAt) && (
                  <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
                    {contribEmailSentAt && (
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 600, color: '#1D4ED8' }}>
                        Email sent: {formatDateTime(contribEmailSentAt)}
                      </Typography>
                    )}
                    {contribWaSentAt && (
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.forest }}>
                        WhatsApp opened: {formatDateTime(contribWaSentAt)}
                      </Typography>
                    )}
                  </Stack>
                )}
              </Box>
            )}
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            bgcolor: '#FFFFFF',
            backgroundImage: 'none',
            px: 3,
            py: 2,
            borderTop: `1px solid ${PALETTE.glassBorder}`,
            flexWrap: 'wrap',
            gap: 1,
            justifyContent: 'space-between',
          }}
        >
          <Button
            type="button"
            variant="text"
            disabled={contribSaving}
            onClick={() => setContribModalOpen(false)}
            sx={{ fontWeight: 700, color: PALETTE.inkMuted, textTransform: 'none' }}
          >
            Close
          </Button>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant="outlined"
              disabled={contribSaving}
              onClick={() => void handleSaveContributorInvite(false)}
              sx={{
                borderRadius: '12px',
                borderColor: PALETTE.glassBorderStrong,
                borderWidth: '1.5px',
                color: PALETTE.ink,
                fontWeight: 700,
                fontSize: '0.82rem',
                textTransform: 'none',
              }}
            >
              Save Link Only (No Email)
            </Button>
            <Button
              type="button"
              variant="contained"
              disabled={contribSaving}
              startIcon={contribSaving ? <CircularProgress size={14} color="inherit" /> : <Send size={14} />}
              onClick={() => void handleSaveContributorInvite(true)}
              sx={{
                borderRadius: '12px',
                bgcolor: PALETTE.forest,
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                textTransform: 'none',
                '&:hover': { bgcolor: PALETTE.emerald },
              }}
            >
              {contribSaving ? 'Saving...' : 'Save & Send Email Invite'}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
