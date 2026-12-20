'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import ChatIcon from '@mui/icons-material/Chat';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { auth } from '@/lib/firebase/client';
import { useSociety } from '@/context/SocietyContext';
import {
  getContributorOnboardingsOrgAdmin,
  reviewContributorOnboardingOrgAdmin,
  updateContributorTermsOrgAdmin,
  type ContributorOnboardingAdminSummary,
} from '@/lib/actions/contributorOnboarding';
import {
  AGREEMENT_CLAUSES,
  GOV_ID_OPTIONS,
  PAYOUT_MODE_OPTIONS,
  STATUS_META,
  WORK_MODE_OPTIONS,
  buildSignedAgreementReceiptText,
  doesAccountNameMatchLegal,
  getPayoutModeLabel,
  getWorkModeLabel,
  toWaDigits,
  type ContributorOnboardingRecord,
  type ContributorOnboardingStatus,
  type ContributorPayoutMode,
  type ContributorWorkMode,
} from '@/lib/contributors/contributorConstants';

interface OrgContributorCompliancePanelProps {
  organizationId?: string;
}

const EMPTY_SUMMARY: ContributorOnboardingAdminSummary = {
  total: 0,
  invited: 0,
  inProgress: 0,
  submitted: 0,
  changesRequested: 0,
  verified: 0,
  remoteCount: 0,
  onsiteCount: 0,
  weeklyStipendCount: 0,
  perDeliverableCount: 0,
  volunteerCount: 0,
};

function computeSummary(
  records: ContributorOnboardingRecord[]
): ContributorOnboardingAdminSummary {
  const next: ContributorOnboardingAdminSummary = { ...EMPTY_SUMMARY };
  next.total = records.length;
  for (const r of records) {
    if (r.status === 'invited') next.invited += 1;
    else if (r.status === 'in_progress') next.inProgress += 1;
    else if (r.status === 'submitted') next.submitted += 1;
    else if (r.status === 'changes_requested') next.changesRequested += 1;
    else if (r.status === 'verified') next.verified += 1;

    if (r.workMode === 'on_site') next.onsiteCount += 1;
    else next.remoteCount += 1;

    if (r.payoutMode === 'weekly_stipend') next.weeklyStipendCount += 1;
    else if (r.payoutMode === 'volunteer') next.volunteerCount += 1;
    else next.perDeliverableCount += 1;
  }
  return next;
}

function csvEscapeText(value: string | null | undefined): string {
  const raw = (value ?? '').toString().replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function csvEscapeNuban(accountNumber: string | null | undefined): string {
  const digits = (accountNumber ?? '').replace(/\D/g, '');
  if (!digits) return '""';
  // Excel & Google Sheets preserve leading zeros when written as ="0123456789"
  const formula = `="${digits}"`;
  return `"${formula.replace(/"/g, '""')}"`;
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return 'Not yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not yet';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not recorded';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function maskAccountNumber(num: string): string {
  const digits = (num || '').replace(/\D/g, '');
  if (!digits) return 'Not added';
  if (digits.length <= 4) return digits;
  return `•••• ${digits.slice(-4)}`;
}

function getGovIdLabel(type: string): string {
  const match = GOV_ID_OPTIONS.find((o) => o.value === type);
  return match ? match.label : type || 'Not selected';
}

function getDisplayName(record: ContributorOnboardingRecord): string {
  return record.signedLegalName || record.fullName || record.email;
}

function hasBankNameMismatch(record: ContributorOnboardingRecord): boolean {
  if (record.payoutMode === 'volunteer') return false;
  if (record.accountMismatchNote?.trim()) return true;
  const legal = record.signedLegalName || record.fullName;
  if (!record.accountHolderName.trim() || !legal.trim()) return false;
  return !doesAccountNameMatchLegal(record.accountHolderName, legal);
}

async function getFreshIdToken(): Promise<string | null> {
  try {
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export default function OrgContributorCompliancePanel({
  organizationId,
}: OrgContributorCompliancePanelProps) {
  const { profile } = useSociety();
  const [records, setRecords] = useState<ContributorOnboardingRecord[]>([]);
  const [summary, setSummary] =
    useState<ContributorOnboardingAdminSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  type StatusFilterValue =
    | 'all'
    | 'invited_or_drafting'
    | ContributorOnboardingStatus;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all');
  const [workModeFilter, setWorkModeFilter] = useState<
    'all' | ContributorWorkMode
  >('all');
  const [payoutModeFilter, setPayoutModeFilter] = useState<
    'all' | ContributorPayoutMode
  >('all');

  // Inspect Dossier Modal state
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [editWorkMode, setEditWorkMode] =
    useState<ContributorWorkMode>('remote');
  const [editPayoutMode, setEditPayoutMode] =
    useState<ContributorPayoutMode>('per_deliverable');
  const [editRateNote, setEditRateNote] = useState('');
  const [savingTerms, setSavingTerms] = useState(false);

  const [reviewNote, setReviewNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState<
    'verified' | 'changes_requested' | null
  >(null);
  const [reviewFeedback, setReviewFeedback] = useState<{
    severity: 'success' | 'warning' | 'error';
    message: string;
    whatsappUrl?: string;
  } | null>(null);

  const [toast, setToast] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  const showToast = (
    message: string,
    severity: 'success' | 'error' | 'info' = 'success'
  ) => {
    setToast({ open: true, message, severity });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const idToken = await getFreshIdToken();
        const res = await getContributorOnboardingsOrgAdmin(
          idToken,
          profile?.uid
        );
        if (!active) return;
        if (res.success) {
          setRecords(res.records);
          setSummary(res.summary);
          setError(null);
        } else {
          setError(res.error || 'Could not load contributor files.');
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load contributor files.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [profile?.uid, organizationId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const idToken = await getFreshIdToken();
      const res = await getContributorOnboardingsOrgAdmin(
        idToken,
        profile?.uid
      );
      if (res.success) {
        setRecords(res.records);
        setSummary(res.summary);
      } else {
        setError(res.error || 'Could not refresh contributor files.');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not refresh contributor files.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) || null,
    [records, selectedRecordId]
  );

  const openDossier = (record: ContributorOnboardingRecord) => {
    setSelectedRecordId(record.id);
    setEditWorkMode(record.workMode);
    setEditPayoutMode(record.payoutMode);
    setEditRateNote(record.payoutRateNote || '');
    setReviewNote(record.adminReviewNote || '');
    setReviewFeedback(null);
  };

  const closeDossier = () => {
    setSelectedRecordId(null);
    setReviewFeedback(null);
  };

  const replaceRecord = (updated: ContributorOnboardingRecord) => {
    setRecords((prev) => {
      const next = prev.map((r) => (r.id === updated.id ? updated : r));
      setSummary(computeSummary(next));
      return next;
    });
  };

  const verifiedPayoutRecords = useMemo(
    () =>
      records.filter(
        (r) => r.status === 'verified' && r.payoutMode !== 'volunteer'
      ),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === 'invited_or_drafting') {
        if (r.status !== 'invited' && r.status !== 'in_progress') return false;
      } else if (statusFilter !== 'all' && r.status !== statusFilter) {
        return false;
      }
      if (workModeFilter !== 'all' && r.workMode !== workModeFilter) {
        return false;
      }
      if (payoutModeFilter !== 'all' && r.payoutMode !== payoutModeFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        r.fullName,
        r.signedLegalName,
        r.email,
        r.whatsappPhone,
        r.bankName,
        r.accountNumber,
        r.accountHolderName,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [records, searchQuery, statusFilter, workModeFilter, payoutModeFilter]);

  const handleExportCsv = () => {
    if (verifiedPayoutRecords.length === 0) {
      showToast('No verified paid contributors to export yet.', 'info');
      return;
    }

    const headers = [
      'Legal Name',
      'Email',
      'WhatsApp',
      'Work Mode',
      'Payout Mode',
      'Rate Note',
      'Bank Name',
      'Account Number',
      'Account Holder Name',
      'Account Mismatch Note',
      'Verified At',
    ];

    const rows = verifiedPayoutRecords.map((r) => [
      csvEscapeText(r.signedLegalName || r.fullName),
      csvEscapeText(r.email),
      csvEscapeText(r.whatsappPhone),
      csvEscapeText(getWorkModeLabel(r.workMode)),
      csvEscapeText(getPayoutModeLabel(r.payoutMode)),
      csvEscapeText(r.payoutRateNote || ''),
      csvEscapeText(r.bankName),
      csvEscapeNuban(r.accountNumber),
      csvEscapeText(r.accountHolderName),
      csvEscapeText(r.accountMismatchNote || ''),
      csvEscapeText(r.verifiedAt || ''),
    ]);

    const csvBody = [
      headers.map((h) => csvEscapeText(h)).join(','),
      ...rows.map((cols) => cols.join(',')),
    ].join('\r\n');

    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `foodnerve-verified-payouts-${dateStamp}.csv`;

    const blob = new Blob([`\uFEFF${csvBody}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(
      `Exported ${verifiedPayoutRecords.length} verified payout row${
        verifiedPayoutRecords.length === 1 ? '' : 's'
      }.`,
      'success'
    );
  };

  const handleSaveTerms = async () => {
    if (!selectedRecord) return;
    setSavingTerms(true);
    setReviewFeedback(null);
    try {
      const idToken = await getFreshIdToken();
      const res = await updateContributorTermsOrgAdmin(
        {
          onboardingId: selectedRecord.id,
          workMode: editWorkMode,
          payoutMode: editPayoutMode,
          payoutRateNote: editRateNote.trim() || null,
        },
        idToken,
        profile?.uid
      );
      if (res.success && res.record) {
        replaceRecord(res.record);
        showToast('Work and pay terms saved.', 'success');
      } else {
        showToast(res.error || 'Could not save terms.', 'error');
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Could not save terms.',
        'error'
      );
    } finally {
      setSavingTerms(false);
    }
  };

  const handleReviewDecision = async (
    decision: 'verified' | 'changes_requested'
  ) => {
    if (!selectedRecord) return;
    const trimmedNote = reviewNote.trim();
    if (decision === 'changes_requested' && !trimmedNote) {
      setReviewFeedback({
        severity: 'error',
        message: 'Write a short note explaining what to fix first.',
      });
      return;
    }

    setReviewBusy(decision);
    setReviewFeedback(null);
    try {
      const idToken = await getFreshIdToken();
      const res = await reviewContributorOnboardingOrgAdmin(
        {
          onboardingId: selectedRecord.id,
          decision,
          adminReviewNote: trimmedNote || null,
        },
        idToken,
        profile?.uid
      );
      if (res.success && res.record) {
        replaceRecord(res.record);
        if (decision === 'verified') {
          setReviewNote('');
          const msg = res.emailSent
            ? 'Verified and payouts unlocked. Email sent.'
            : `Verified and payouts unlocked. Email not sent: ${
                res.emailError || 'Mail service is off.'
              }`;
          setReviewFeedback({
            severity: res.emailSent ? 'success' : 'warning',
            message: msg,
          });
          showToast('Contributor verified.', 'success');
        } else {
          const msg = res.emailSent
            ? 'Fix request saved and email sent.'
            : `Fix request saved. Email not sent: ${
                res.emailError || 'Send the WhatsApp notice below.'
              }`;
          setReviewFeedback({
            severity: res.emailSent ? 'success' : 'warning',
            message: msg,
            whatsappUrl: res.whatsappUrl,
          });
          showToast('Fix request saved.', 'success');
        }
      } else {
        setReviewFeedback({
          severity: 'error',
          message: res.error || 'Could not save review decision.',
        });
      }
    } catch (err: unknown) {
      setReviewFeedback({
        severity: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not save review decision.',
      });
    } finally {
      setReviewBusy(null);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied.`, 'success');
    } catch {
      showToast(`Could not copy ${label.toLowerCase()}.`, 'error');
    }
  };

  const handleDownloadReceipt = (record: ContributorOnboardingRecord) => {
    const receipt = buildSignedAgreementReceiptText(record);
    const safeSlug = (record.signedLegalName || record.fullName || 'contributor')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([receipt], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `foodnerve-agreement-${safeSlug || 'receipt'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Receipt downloaded.', 'success');
  };

  const draftingCount = summary.invited + summary.inProgress;

  const kpiCards: Array<{
    key: string;
    label: string;
    value: number;
    color: string;
    bg: string;
    filterValue: StatusFilterValue;
  }> = [
    {
      key: 'submitted',
      label: 'Pending Review',
      value: summary.submitted,
      color: '#b45309',
      bg: '#fef3c7',
      filterValue: 'submitted',
    },
    {
      key: 'verified',
      label: 'Verified & Payout Ready',
      value: summary.verified,
      color: '#059669',
      bg: '#d1fae5',
      filterValue: 'verified',
    },
    {
      key: 'changes_requested',
      label: 'Fix Requested',
      value: summary.changesRequested,
      color: '#b91c1c',
      bg: '#fee2e2',
      filterValue: 'changes_requested',
    },
    {
      key: 'drafting',
      label: 'Invited / Drafting',
      value: draftingCount,
      color: '#0369a1',
      bg: '#e0f2fe',
      filterValue: 'invited_or_drafting',
    },
  ];

  const termsDirty = selectedRecord
    ? editWorkMode !== selectedRecord.workMode ||
      editPayoutMode !== selectedRecord.payoutMode ||
      editRateNote.trim() !== (selectedRecord.payoutRateNote || '').trim()
    : false;

  const selectedWaDigits = selectedRecord
    ? toWaDigits(selectedRecord.whatsappPhone)
    : '';
  const selectedHasMismatch = selectedRecord
    ? hasBankNameMismatch(selectedRecord)
    : false;

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      {/* KPI Strip */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 1.5,
        }}
      >
        {kpiCards.map((card) => {
          const isSelected = statusFilter === card.filterValue;
          return (
            <Paper
              key={card.key}
              elevation={0}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === card.filterValue ? 'all' : card.filterValue
                )
              }
              sx={{
                p: 2,
                borderRadius: '16px',
                border: `1.5px solid ${
                  isSelected ? card.color : '#e2e8f0'
                }`,
                bgcolor: isSelected ? alpha(card.color, 0.05) : '#ffffff',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': {
                  borderColor: card.color,
                  boxShadow: `0 6px 20px -6px ${alpha(card.color, 0.2)}`,
                },
              }}
            >
              <Typography
                sx={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {card.label}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mt: 0.75,
                }}
              >
                <Typography
                  sx={{
                    fontSize: { xs: '1.45rem', md: '1.75rem' },
                    fontWeight: 900,
                    color: '#0f172a',
                    lineHeight: 1,
                  }}
                >
                  {card.value}
                </Typography>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: card.color,
                    boxShadow: `0 0 0 4px ${card.bg}`,
                  }}
                />
              </Box>
            </Paper>
          );
        })}
      </Box>

      {/* Controls Bar */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.75, md: 2 },
          borderRadius: '18px',
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'stretch', md: 'center' },
            gap: 1.5,
          }}
        >
          <TextField
            size="small"
            fullWidth
            placeholder="Search by name, email, WhatsApp, bank, or account number"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: '#64748b' }} />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
                bgcolor: '#f8fafc',
              },
            }}
          />

          <Stack
            direction="row"
            sx={{
              gap: 1,
              flexShrink: 0,
              flexWrap: 'wrap',
              justifyContent: { xs: 'space-between', md: 'flex-end' },
            }}
          >
            <Tooltip title="Refresh list">
              <span>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  startIcon={
                    refreshing ? (
                      <CircularProgress size={14} />
                    ) : (
                      <RefreshIcon sx={{ fontSize: 17 }} />
                    )
                  }
                  sx={{
                    borderRadius: '10px',
                    borderColor: '#cbd5e1',
                    color: '#0f172a',
                    textTransform: 'none',
                    fontWeight: 700,
                    px: 1.75,
                    height: 38,
                  }}
                >
                  Refresh
                </Button>
              </span>
            </Tooltip>

            <Button
              variant="contained"
              size="small"
              onClick={handleExportCsv}
              disabled={verifiedPayoutRecords.length === 0}
              startIcon={<DownloadIcon sx={{ fontSize: 17 }} />}
              sx={{
                borderRadius: '10px',
                bgcolor: '#059669',
                color: '#ffffff',
                textTransform: 'none',
                fontWeight: 800,
                px: 2,
                height: 38,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#047857' },
              }}
            >
              Export Verified CSV ({verifiedPayoutRecords.length})
            </Button>
          </Stack>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(3, minmax(0, 1fr))',
            },
            gap: 1.25,
          }}
        >
          <FormControl size="small" fullWidth>
            <InputLabel id="contrib-status-label">Status</InputLabel>
            <Select
              labelId="contrib-status-label"
              label="Status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilterValue)
              }
              sx={{ borderRadius: '10px', bgcolor: '#f8fafc' }}
            >
              <MenuItem value="all">All Statuses ({summary.total})</MenuItem>
              <MenuItem value="submitted">
                Pending Review ({summary.submitted})
              </MenuItem>
              <MenuItem value="verified">
                Verified ({summary.verified})
              </MenuItem>
              <MenuItem value="changes_requested">
                Fix Requested ({summary.changesRequested})
              </MenuItem>
              <MenuItem value="invited_or_drafting">
                Invited / Drafting ({draftingCount})
              </MenuItem>
              <MenuItem value="in_progress">
                In Progress ({summary.inProgress})
              </MenuItem>
              <MenuItem value="invited">Invited ({summary.invited})</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="contrib-workmode-label">Work Mode</InputLabel>
            <Select
              labelId="contrib-workmode-label"
              label="Work Mode"
              value={workModeFilter}
              onChange={(e) =>
                setWorkModeFilter(
                  e.target.value as 'all' | ContributorWorkMode
                )
              }
              sx={{ borderRadius: '10px', bgcolor: '#f8fafc' }}
            >
              <MenuItem value="all">All Work Modes</MenuItem>
              {WORK_MODE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.shortLabel} (
                  {opt.value === 'on_site'
                    ? summary.onsiteCount
                    : summary.remoteCount}
                  )
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="contrib-payout-label">Payout Mode</InputLabel>
            <Select
              labelId="contrib-payout-label"
              label="Payout Mode"
              value={payoutModeFilter}
              onChange={(e) =>
                setPayoutModeFilter(
                  e.target.value as 'all' | ContributorPayoutMode
                )
              }
              sx={{ borderRadius: '10px', bgcolor: '#f8fafc' }}
            >
              <MenuItem value="all">All Pay Plans</MenuItem>
              {PAYOUT_MODE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.shortLabel} (
                  {opt.value === 'weekly_stipend'
                    ? summary.weeklyStipendCount
                    : opt.value === 'volunteer'
                      ? summary.volunteerCount
                      : summary.perDeliverableCount}
                  )
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Error Banner */}
      {error && (
        <Alert
          severity="error"
          sx={{ borderRadius: '14px' }}
          action={
            <Button color="inherit" size="small" onClick={handleRefresh}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading / Empty / List */}
      {loading ? (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            borderRadius: '18px',
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            textAlign: 'center',
          }}
        >
          <CircularProgress size={30} sx={{ color: '#059669' }} />
          <Typography sx={{ mt: 1.5, color: '#64748b', fontSize: '0.88rem' }}>
            Loading contributor files...
          </Typography>
        </Paper>
      ) : filteredRecords.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            borderRadius: '18px',
            border: '1px dashed #cbd5e1',
            bgcolor: '#ffffff',
            textAlign: 'center',
          }}
        >
          <Typography
            sx={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}
          >
            {records.length === 0
              ? 'No contributors invited yet'
              : 'No matching contributors'}
          </Typography>
          <Typography
            sx={{ color: '#64748b', fontSize: '0.85rem', mt: 0.5 }}
          >
            {records.length === 0
              ? 'Invite contributors from the writers review desk to see their signed files here.'
              : 'Try clearing your search or changing one of the filters above.'}
          </Typography>
          {records.length > 0 && (
            <Button
              size="small"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setWorkModeFilter('all');
                setPayoutModeFilter('all');
              }}
              sx={{
                mt: 2,
                textTransform: 'none',
                fontWeight: 700,
                color: '#059669',
              }}
            >
              Reset Filters
            </Button>
          )}
        </Paper>
      ) : (
        <>
          {/* Desktop Table */}
          <TableContainer
            component={Paper}
            elevation={0}
            sx={{
              display: { xs: 'none', md: 'block' },
              borderRadius: '18px',
              border: '1px solid #e2e8f0',
              bgcolor: '#ffffff',
              overflowX: 'auto',
            }}
          >
            <Table size="small">
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: '#f8fafc',
                    '& th': {
                      fontWeight: 800,
                      fontSize: '0.72rem',
                      color: '#475569',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      py: 1.5,
                      borderBottom: '1px solid #e2e8f0',
                    },
                  }}
                >
                  <TableCell>Contributor</TableCell>
                  <TableCell>Work Mode</TableCell>
                  <TableCell>Pay Plan</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Bank Summary</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRecords.map((record) => {
                  const meta = STATUS_META[record.status];
                  const mismatch = hasBankNameMismatch(record);
                  const dateLabel =
                    record.status === 'verified'
                      ? `Verified ${formatDateShort(record.verifiedAt)}`
                      : record.submittedAt
                        ? `Sent ${formatDateShort(record.submittedAt)}`
                        : `Invited ${formatDateShort(record.invitedAt)}`;

                  return (
                    <TableRow
                      key={record.id}
                      hover
                      sx={{
                        '& td': { py: 1.5, borderBottom: '1px solid #f1f5f9' },
                        '&:last-child td': { borderBottom: 'none' },
                      }}
                    >
                      <TableCell>
                        <Box>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.75,
                            }}
                          >
                            <Typography
                              sx={{
                                fontWeight: 800,
                                fontSize: '0.86rem',
                                color: '#0f172a',
                              }}
                            >
                              {getDisplayName(record)}
                            </Typography>
                            {mismatch && (
                              <Tooltip title="Bank holder name differs from legal name">
                                <WarningAmberIcon
                                  sx={{ fontSize: 16, color: '#d97706' }}
                                />
                              </Tooltip>
                            )}
                          </Box>
                          <Typography
                            sx={{ fontSize: '0.74rem', color: '#64748b' }}
                          >
                            {record.email}
                          </Typography>
                        </Box>
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={
                            record.workMode === 'on_site' ? 'On-Site' : 'Remote'
                          }
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            height: 22,
                            borderRadius: '7px',
                            bgcolor:
                              record.workMode === 'on_site'
                                ? '#ede9fe'
                                : '#f1f5f9',
                            color:
                              record.workMode === 'on_site'
                                ? '#6d28d9'
                                : '#334155',
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            color: '#0f172a',
                          }}
                        >
                          {getPayoutModeLabel(record.payoutMode)}
                        </Typography>
                        {record.payoutRateNote && (
                          <Typography
                            sx={{ fontSize: '0.72rem', color: '#64748b' }}
                          >
                            {record.payoutRateNote}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={meta.shortLabel}
                          sx={{
                            fontWeight: 800,
                            fontSize: '0.7rem',
                            height: 22,
                            borderRadius: '7px',
                            bgcolor: meta.bgHex,
                            color: meta.hex,
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        {record.payoutMode === 'volunteer' ? (
                          <Typography
                            sx={{ fontSize: '0.76rem', color: '#64748b' }}
                          >
                            Volunteer (no bank)
                          </Typography>
                        ) : record.bankName ? (
                          <Box>
                            <Typography
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                color: '#0f172a',
                              }}
                            >
                              {record.bankName}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: '0.72rem',
                                color: '#64748b',
                                fontFamily: 'monospace',
                              }}
                            >
                              {maskAccountNumber(record.accountNumber)}
                            </Typography>
                          </Box>
                        ) : (
                          <Typography
                            sx={{ fontSize: '0.76rem', color: '#94a3b8' }}
                          >
                            Not added yet
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography
                          sx={{ fontSize: '0.76rem', color: '#475569' }}
                        >
                          {dateLabel}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => openDossier(record)}
                          startIcon={
                            <VisibilityOutlinedIcon sx={{ fontSize: 15 }} />
                          }
                          sx={{
                            borderRadius: '9px',
                            borderColor: '#cbd5e1',
                            color: '#0f172a',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            textTransform: 'none',
                            whiteSpace: 'nowrap',
                            '&:hover': {
                              borderColor: '#059669',
                              bgcolor: alpha('#059669', 0.06),
                              color: '#047857',
                            },
                          }}
                        >
                          Inspect Dossier
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Mobile Cards */}
          <Stack
            sx={{
              display: { xs: 'flex', md: 'none' },
              gap: 1.5,
            }}
          >
            {filteredRecords.map((record) => {
              const meta = STATUS_META[record.status];
              const mismatch = hasBankNameMismatch(record);
              const dateLabel =
                record.status === 'verified'
                  ? `Verified ${formatDateShort(record.verifiedAt)}`
                  : record.submittedAt
                    ? `Sent ${formatDateShort(record.submittedAt)}`
                    : `Invited ${formatDateShort(record.invitedAt)}`;

              return (
                <Paper
                  key={record.id}
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    bgcolor: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.25,
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                        }}
                      >
                        <Typography
                          noWrap
                          sx={{
                            fontWeight: 800,
                            fontSize: '0.92rem',
                            color: '#0f172a',
                          }}
                        >
                          {getDisplayName(record)}
                        </Typography>
                        {mismatch && (
                          <WarningAmberIcon
                            sx={{ fontSize: 16, color: '#d97706' }}
                          />
                        )}
                      </Box>
                      <Typography
                        noWrap
                        sx={{ fontSize: '0.75rem', color: '#64748b' }}
                      >
                        {record.email}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={meta.shortLabel}
                      sx={{
                        fontWeight: 800,
                        fontSize: '0.68rem',
                        height: 22,
                        borderRadius: '7px',
                        bgcolor: meta.bgHex,
                        color: meta.hex,
                        flexShrink: 0,
                      }}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={
                        record.workMode === 'on_site' ? 'On-Site' : 'Remote'
                      }
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.68rem',
                        height: 21,
                        bgcolor:
                          record.workMode === 'on_site'
                            ? '#ede9fe'
                            : '#f1f5f9',
                        color:
                          record.workMode === 'on_site'
                            ? '#6d28d9'
                            : '#334155',
                      }}
                    />
                    <Chip
                      size="small"
                      label={`${getPayoutModeLabel(record.payoutMode)}${
                        record.payoutRateNote
                          ? ` (${record.payoutRateNote})`
                          : ''
                      }`}
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.68rem',
                        height: 21,
                        bgcolor: '#f8fafc',
                        color: '#334155',
                        border: '1px solid #e2e8f0',
                      }}
                    />
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.76rem',
                      color: '#475569',
                    }}
                  >
                    <span>
                      {record.payoutMode === 'volunteer'
                        ? 'Volunteer (no bank)'
                        : record.bankName
                          ? `${record.bankName} (${maskAccountNumber(
                              record.accountNumber
                            )})`
                          : 'Bank not added yet'}
                    </span>
                    <span style={{ color: '#64748b' }}>{dateLabel}</span>
                  </Box>

                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    onClick={() => openDossier(record)}
                    startIcon={
                      <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                    }
                    sx={{
                      borderRadius: '10px',
                      borderColor: '#cbd5e1',
                      color: '#0f172a',
                      fontWeight: 700,
                      textTransform: 'none',
                    }}
                  >
                    Inspect Dossier
                  </Button>
                </Paper>
              );
            })}
          </Stack>
        </>
      )}

      {/* Inspect Dossier Dialog */}
      <Dialog
        open={Boolean(selectedRecord)}
        onClose={closeDossier}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: { xs: '18px', md: '24px' },
              bgcolor: '#f8fafc',
              backgroundImage: 'none',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              border: '1px solid #e2e8f0',
            },
          },
        }}
      >
        {selectedRecord && (
          <>
            {/* Dialog Header */}
            <Box
              sx={{
                px: { xs: 2, md: 3 },
                py: 2,
                bgcolor: '#ffffff',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 1.5,
                flexShrink: 0,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    flexWrap: 'wrap',
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: { xs: '1.02rem', md: '1.18rem' },
                      color: '#0f172a',
                    }}
                  >
                    {getDisplayName(selectedRecord)}
                  </Typography>
                  <Chip
                    size="small"
                    label={STATUS_META[selectedRecord.status].label}
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.68rem',
                      height: 22,
                      bgcolor: STATUS_META[selectedRecord.status].bgHex,
                      color: STATUS_META[selectedRecord.status].hex,
                    }}
                  />
                </Box>
                <Typography
                  sx={{
                    fontSize: '0.78rem',
                    color: '#64748b',
                    mt: 0.35,
                  }}
                >
                  {selectedRecord.email}
                  {selectedRecord.whatsappPhone
                    ? ` • ${selectedRecord.whatsappPhone}`
                    : ''}
                </Typography>
              </Box>

              <Stack direction="row" sx={{ gap: 1, flexShrink: 0 }}>
                {selectedWaDigits && (
                  <Tooltip title="Open WhatsApp chat">
                    <IconButton
                      component="a"
                      href={`https://wa.me/${selectedWaDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="small"
                      sx={{
                        bgcolor: '#dcfce7',
                        color: '#15803d',
                        '&:hover': { bgcolor: '#bbf7d0' },
                      }}
                    >
                      <ChatIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                )}
                <IconButton
                  onClick={closeDossier}
                  size="small"
                  sx={{
                    bgcolor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
                  }}
                >
                  <CloseIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Stack>
            </Box>

            {/* Dialog Scrollable Body */}
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                p: { xs: 2, md: 3 },
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {/* Terms Editor */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  bgcolor: '#ffffff',
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    color: '#0f172a',
                    mb: 1.5,
                  }}
                >
                  Work & Pay Terms
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(3, minmax(0, 1fr))',
                    },
                    gap: 1.5,
                    alignItems: 'center',
                  }}
                >
                  <FormControl size="small" fullWidth>
                    <InputLabel id="dossier-workmode-label">
                      Work Mode
                    </InputLabel>
                    <Select
                      labelId="dossier-workmode-label"
                      label="Work Mode"
                      value={editWorkMode}
                      onChange={(e) =>
                        setEditWorkMode(e.target.value as ContributorWorkMode)
                      }
                      sx={{ borderRadius: '10px' }}
                    >
                      {WORK_MODE_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" fullWidth>
                    <InputLabel id="dossier-payout-label">
                      Payout Mode
                    </InputLabel>
                    <Select
                      labelId="dossier-payout-label"
                      label="Payout Mode"
                      value={editPayoutMode}
                      onChange={(e) =>
                        setEditPayoutMode(
                          e.target.value as ContributorPayoutMode
                        )
                      }
                      sx={{ borderRadius: '10px' }}
                    >
                      {PAYOUT_MODE_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    size="small"
                    fullWidth
                    label="Rate Note"
                    placeholder="e.g. ₦25,000/week"
                    value={editRateNote}
                    onChange={(e) => setEditRateNote(e.target.value)}
                    sx={{
                      '& .MuiOutlinedInput-root': { borderRadius: '10px' },
                    }}
                  />
                </Box>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    mt: 1.5,
                  }}
                >
                  <Button
                    size="small"
                    variant="contained"
                    onClick={handleSaveTerms}
                    disabled={savingTerms || !termsDirty}
                    startIcon={
                      savingTerms ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <SaveOutlinedIcon sx={{ fontSize: 16 }} />
                      )
                    }
                    sx={{
                      borderRadius: '9px',
                      bgcolor: '#0f172a',
                      textTransform: 'none',
                      fontWeight: 700,
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#1e293b' },
                    }}
                  >
                    Save Terms
                  </Button>
                </Box>
              </Paper>

              {/* Section 1: Signed Agreements Audit */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  bgcolor: '#ffffff',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 1,
                    mb: 1.5,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <GavelOutlinedIcon
                      sx={{ fontSize: 19, color: '#059669' }}
                    />
                    <Typography
                      sx={{
                        fontWeight: 800,
                        fontSize: '0.9rem',
                        color: '#0f172a',
                      }}
                    >
                      1. Signed Agreements Audit
                    </Typography>
                    <Chip
                      size="small"
                      label={`Version ${selectedRecord.agreementVersion}`}
                      sx={{
                        height: 20,
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        bgcolor: '#f1f5f9',
                        color: '#334155',
                      }}
                    />
                  </Box>

                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => handleDownloadReceipt(selectedRecord)}
                    startIcon={
                      <DescriptionOutlinedIcon sx={{ fontSize: 15 }} />
                    }
                    sx={{
                      borderRadius: '9px',
                      borderColor: '#cbd5e1',
                      color: '#0f172a',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      textTransform: 'none',
                    }}
                  >
                    Download Receipt (.txt)
                  </Button>
                </Box>

                <Stack sx={{ gap: 0.9, mb: 1.75 }}>
                  {AGREEMENT_CLAUSES.map((clause) => {
                    if (
                      clause.onSiteOnly &&
                      selectedRecord.workMode !== 'on_site' &&
                      !selectedRecord.acceptedOnsiteRules
                    ) {
                      return null;
                    }
                    const accepted = Boolean(selectedRecord[clause.field]);
                    return (
                      <Box
                        key={clause.id}
                        sx={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1,
                          p: 1,
                          borderRadius: '10px',
                          bgcolor: accepted ? '#f0fdf4' : '#f8fafc',
                          border: `1px solid ${
                            accepted ? '#bbf7d0' : '#e2e8f0'
                          }`,
                        }}
                      >
                        {accepted ? (
                          <CheckCircleIcon
                            sx={{
                              fontSize: 18,
                              color: '#16a34a',
                              mt: '1px',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <RadioButtonUncheckedIcon
                            sx={{
                              fontSize: 18,
                              color: '#94a3b8',
                              mt: '1px',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <Box>
                          <Typography
                            sx={{
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              color: '#0f172a',
                            }}
                          >
                            {clause.title}
                          </Typography>
                          <Typography
                            sx={{ fontSize: '0.74rem', color: '#475569' }}
                          >
                            {clause.shortLabel}
                          </Typography>
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(3, minmax(0, 1fr))',
                    },
                    gap: 1.25,
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Typed Legal Name
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      {selectedRecord.signedLegalName || 'Not signed yet'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Signed Time
                    </Typography>
                    <Typography
                      sx={{ fontSize: '0.8rem', color: '#0f172a' }}
                    >
                      {formatDateTime(selectedRecord.signedAt)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Signed IP
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.8rem',
                        color: '#0f172a',
                        fontFamily: 'monospace',
                      }}
                    >
                      {selectedRecord.signedIp || 'Not recorded'}
                    </Typography>
                  </Box>
                </Box>

                {selectedRecord.signedPdfUrl && (
                  <Box sx={{ mt: 1.5 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={selectedRecord.signedPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                      sx={{
                        borderRadius: '9px',
                        textTransform: 'none',
                        fontWeight: 700,
                        borderColor: '#cbd5e1',
                        color: '#0f172a',
                      }}
                    >
                      Open Wet-Signed PDF
                    </Button>
                  </Box>
                )}
              </Paper>

              {/* Section 2: Identity, Address & Next-of-Kin */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  bgcolor: '#ffffff',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    mb: 1.5,
                  }}
                >
                  <BadgeOutlinedIcon
                    sx={{ fontSize: 19, color: '#059669' }}
                  />
                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      color: '#0f172a',
                    }}
                  >
                    2. Identity, Address & Next-of-Kin
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: 1.5,
                    mb: 1.5,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Government ID Type
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      {getGovIdLabel(selectedRecord.govIdType)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      ID Number
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        fontFamily: 'monospace',
                      }}
                    >
                      {selectedRecord.govIdNumber || 'Not entered'}
                    </Typography>
                  </Box>
                </Box>

                <Stack
                  direction="row"
                  sx={{ gap: 1, flexWrap: 'wrap', mb: 1.75 }}
                >
                  {selectedRecord.govIdDocumentUrl ? (
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={selectedRecord.govIdDocumentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                      sx={{
                        borderRadius: '9px',
                        textTransform: 'none',
                        fontWeight: 700,
                        borderColor: '#cbd5e1',
                        color: '#0f172a',
                      }}
                    >
                      Open Gov ID File
                    </Button>
                  ) : (
                    <Chip
                      size="small"
                      label="Gov ID file not uploaded"
                      sx={{ bgcolor: '#f1f5f9', color: '#64748b' }}
                    />
                  )}

                  {selectedRecord.schoolAgeProofUrl ? (
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={selectedRecord.schoolAgeProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                      sx={{
                        borderRadius: '9px',
                        textTransform: 'none',
                        fontWeight: 700,
                        borderColor: '#cbd5e1',
                        color: '#0f172a',
                      }}
                    >
                      Open School / Age Proof
                    </Button>
                  ) : (
                    <Chip
                      size="small"
                      label="No school / age proof on file"
                      sx={{ bgcolor: '#f1f5f9', color: '#64748b' }}
                    />
                  )}
                </Stack>

                <Divider sx={{ my: 1.25 }} />

                <Box sx={{ mb: 1.25 }}>
                  <Typography
                    sx={{
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      color: '#64748b',
                      textTransform: 'uppercase',
                    }}
                  >
                    Home Address
                  </Typography>
                  <Typography sx={{ fontSize: '0.84rem', color: '#0f172a' }}>
                    {selectedRecord.residentialAddress || 'Not entered'}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(3, minmax(0, 1fr))',
                    },
                    gap: 1.25,
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Next-of-Kin Name
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      {selectedRecord.nokName || 'Not entered'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Relationship
                    </Typography>
                    <Typography sx={{ fontSize: '0.84rem', color: '#0f172a' }}>
                      {selectedRecord.nokRelationship || 'Not entered'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Phone
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.84rem',
                        color: '#0f172a',
                        fontFamily: 'monospace',
                      }}
                    >
                      {selectedRecord.nokPhone || 'Not entered'}
                    </Typography>
                  </Box>
                </Box>
              </Paper>

              {/* Section 3: Bank Payout Details */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  bgcolor: '#ffffff',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    mb: 1.5,
                  }}
                >
                  <AccountBalanceIcon
                    sx={{ fontSize: 19, color: '#059669' }}
                  />
                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      color: '#0f172a',
                    }}
                  >
                    3. Bank Payout Details
                  </Typography>
                </Box>

                {selectedRecord.payoutMode === 'volunteer' ? (
                  <Box
                    sx={{
                      p: 1.75,
                      borderRadius: '12px',
                      bgcolor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <Typography
                      sx={{ fontSize: '0.84rem', color: '#475569' }}
                    >
                      Volunteer track (no bank payout required)
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                          xs: '1fr',
                          sm: 'repeat(3, minmax(0, 1fr))',
                        },
                        gap: 1.25,
                        p: 1.5,
                        borderRadius: '12px',
                        bgcolor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <Box>
                        <Typography
                          sx={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            color: '#64748b',
                            textTransform: 'uppercase',
                          }}
                        >
                          Bank Name
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: '0.88rem',
                            fontWeight: 800,
                            color: '#0f172a',
                          }}
                        >
                          {selectedRecord.bankName || 'Not entered'}
                        </Typography>
                      </Box>

                      <Box>
                        <Typography
                          sx={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            color: '#64748b',
                            textTransform: 'uppercase',
                          }}
                        >
                          Account Number (NUBAN)
                        </Typography>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.75,
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: '0.95rem',
                              fontWeight: 900,
                              color: '#0f172a',
                              fontFamily: 'monospace',
                            }}
                          >
                            {selectedRecord.accountNumber || 'Not entered'}
                          </Typography>
                          {selectedRecord.accountNumber && (
                            <Tooltip title="Copy 10-digit account number">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  handleCopyText(
                                    selectedRecord.accountNumber,
                                    'Account number'
                                  )
                                }
                                sx={{
                                  p: 0.4,
                                  color: '#059669',
                                  bgcolor: alpha('#059669', 0.1),
                                }}
                              >
                                <ContentCopyIcon sx={{ fontSize: 14 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>

                      <Box>
                        <Typography
                          sx={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            color: '#64748b',
                            textTransform: 'uppercase',
                          }}
                        >
                          Account Holder Name
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: '0.86rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          {selectedRecord.accountHolderName || 'Not entered'}
                        </Typography>
                      </Box>
                    </Box>

                    {selectedHasMismatch && (
                      <Alert
                        severity="warning"
                        icon={<WarningAmberIcon fontSize="small" />}
                        sx={{ borderRadius: '12px' }}
                      >
                        <Typography
                          sx={{ fontWeight: 800, fontSize: '0.82rem' }}
                        >
                          Account holder name differs from legal name
                        </Typography>
                        <Typography sx={{ fontSize: '0.78rem', mt: 0.25 }}>
                          {selectedRecord.accountMismatchNote?.trim()
                            ? `Note from contributor: "${selectedRecord.accountMismatchNote.trim()}"`
                            : 'No mismatch note was saved. Check carefully before verifying.'}
                        </Typography>
                      </Alert>
                    )}
                  </Box>
                )}
              </Paper>
            </Box>

            {/* Review Actions Bar */}
            <Box
              sx={{
                px: { xs: 2, md: 3 },
                py: 2,
                bgcolor: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                flexShrink: 0,
              }}
            >
              {reviewFeedback && (
                <Alert
                  severity={reviewFeedback.severity}
                  sx={{ borderRadius: '12px' }}
                  action={
                    reviewFeedback.whatsappUrl ? (
                      <Button
                        size="small"
                        variant="contained"
                        component="a"
                        href={reviewFeedback.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        startIcon={<ChatIcon sx={{ fontSize: 15 }} />}
                        sx={{
                          bgcolor: '#16a34a',
                          color: '#ffffff',
                          fontWeight: 700,
                          textTransform: 'none',
                          borderRadius: '8px',
                          whiteSpace: 'nowrap',
                          boxShadow: 'none',
                          '&:hover': { bgcolor: '#15803d' },
                        }}
                      >
                        Open WhatsApp Notice
                      </Button>
                    ) : undefined
                  }
                >
                  {reviewFeedback.message}
                </Alert>
              )}

              <TextField
                size="small"
                fullWidth
                multiline
                minRows={2}
                maxRows={4}
                label="Admin Review Note"
                placeholder="Write what needs to be fixed (required when asking for a fix)"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    bgcolor: '#f8fafc',
                  },
                }}
              />

              <Stack
                direction={{ xs: 'column-reverse', sm: 'row' }}
                sx={{
                  gap: 1.25,
                  justifyContent: 'flex-end',
                }}
              >
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => handleReviewDecision('changes_requested')}
                  disabled={Boolean(reviewBusy)}
                  startIcon={
                    reviewBusy === 'changes_requested' ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <CancelOutlinedIcon sx={{ fontSize: 18 }} />
                    )
                  }
                  sx={{
                    borderRadius: '10px',
                    fontWeight: 800,
                    textTransform: 'none',
                    px: 2.25,
                  }}
                >
                  Request Fix
                </Button>

                <Button
                  variant="contained"
                  onClick={() => handleReviewDecision('verified')}
                  disabled={Boolean(reviewBusy)}
                  startIcon={
                    reviewBusy === 'verified' ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <VerifiedUserIcon sx={{ fontSize: 18 }} />
                    )
                  }
                  sx={{
                    borderRadius: '10px',
                    bgcolor: '#059669',
                    color: '#ffffff',
                    fontWeight: 800,
                    textTransform: 'none',
                    px: 2.5,
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#047857' },
                  }}
                >
                  Verify & Unlock Payouts
                </Button>
              </Stack>
            </Box>
          </>
        )}
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={3600}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={toast.severity}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          sx={{ borderRadius: '10px', fontWeight: 600 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
