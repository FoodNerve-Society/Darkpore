'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { auth } from '@/lib/firebase/client';
import { useSociety } from '@/context/SocietyContext';
import {
  AGREEMENT_CLAUSES,
  GOV_ID_OPTIONS,
  NIGERIAN_BANKS,
  STATUS_META,
  buildSignedAgreementReceiptText,
  doesAccountNameMatchLegal,
  getPayoutModeLabel,
  getWorkModeLabel,
  type ContributorOnboardingRecord,
  type GovIdType,
} from '@/lib/contributors/contributorConstants';
import {
  getMyContributorOnboarding,
  saveMyContributorOnboardingDraft,
  submitMyContributorOnboarding,
  type ContributorOnboardingFormInput,
} from '@/lib/actions/contributorOnboarding';

interface ContributorComplianceBlockProps {
  initialRecord?: ContributorOnboardingRecord | null;
  onRecordUpdated?: (record: ContributorOnboardingRecord | null) => void;
}

interface UploadState {
  uploading: boolean;
  progress: number;
  error: string | null;
  fileName: string | null;
}

const ALLOWED_DOC_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_DOC_BYTES = 10 * 1024 * 1024;

function normalizeFileContentType(file: File): string {
  const raw = (file.type || '').trim().toLowerCase();
  if (ALLOWED_DOC_TYPES.has(raw)) return raw;
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return raw || 'application/octet-stream';
}

function uploadComplianceFile(
  file: File,
  onProgress: (pct: number) => void
): Promise<string> {
  const contentType = normalizeFileContentType(file);
  if (!ALLOWED_DOC_TYPES.has(contentType)) {
    return Promise.reject(
      new Error('Please upload a JPG, PNG, WebP image, or PDF file.')
    );
  }
  if (file.size <= 0 || file.size > MAX_DOC_BYTES) {
    return Promise.reject(new Error('File must be smaller than 10MB.'));
  }

  return fetch('/api/writers/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      contentType,
      fileSize: file.size,
      kind: 'compliance_doc',
    }),
  }).then(async (res) => {
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.uploadUrl) {
      throw new Error(data?.error || 'Could not start file upload.');
    }

    return new Promise<string>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      xhr.addEventListener('error', () => {
        reject(new Error('Network error while uploading file.'));
      });
      xhr.addEventListener('abort', () => {
        reject(new Error('Upload was cancelled.'));
      });

      if (data.provider === 'cloudinary') {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const parsed = JSON.parse(xhr.responseText);
              const url = parsed?.secure_url || parsed?.url;
              if (!url) {
                reject(new Error('Upload succeeded but no file link returned.'));
                return;
              }
              resolve(String(url));
            } catch {
              reject(new Error('Could not read upload server response.'));
            }
          } else {
            reject(new Error('File upload failed. Please try again.'));
          }
        });
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', String(data.apiKey));
        formData.append('timestamp', String(data.timestamp));
        formData.append('signature', String(data.signature));
        formData.append('folder', String(data.folder));
        xhr.open('POST', String(data.uploadUrl));
        xhr.send(formData);
      } else if (data.provider === 'r2') {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(String(data.publicUrl));
          } else {
            reject(new Error('File upload failed. Please try again.'));
          }
        });
        xhr.open('PUT', String(data.uploadUrl));
        xhr.setRequestHeader('Content-Type', contentType);
        xhr.send(file);
      } else {
        reject(new Error('Unknown upload provider returned by server.'));
      }
    });
  });
}

function getStatusChipText(status: ContributorOnboardingRecord['status']): string {
  switch (status) {
    case 'invited':
      return 'Invited';
    case 'in_progress':
      return 'In Progress';
    case 'submitted':
      return 'Under Admin Review';
    case 'changes_requested':
      return 'Fix Needed';
    case 'verified':
      return 'Verified & Payout Unlocked';
    default:
      return status;
  }
}

export default function ContributorComplianceBlock({
  initialRecord,
  onRecordUpdated,
}: ContributorComplianceBlockProps) {
  const { profile } = useSociety();
  const [loading, setLoading] = useState(initialRecord === undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [record, setRecord] = useState<ContributorOnboardingRecord | null>(
    initialRecord ?? null
  );

  // Form states
  const [acceptedWorkForHire, setAcceptedWorkForHire] = useState(
    Boolean(initialRecord?.acceptedWorkForHire)
  );
  const [acceptedNda, setAcceptedNda] = useState(
    Boolean(initialRecord?.acceptedNda)
  );
  const [acceptedSourceHonesty, setAcceptedSourceHonesty] = useState(
    Boolean(initialRecord?.acceptedSourceHonesty)
  );
  const [acceptedOnsiteRules, setAcceptedOnsiteRules] = useState(
    Boolean(initialRecord?.acceptedOnsiteRules)
  );
  const [signedLegalName, setSignedLegalName] = useState(
    initialRecord?.signedLegalName || ''
  );
  const [signedPdfUrl, setSignedPdfUrl] = useState(
    initialRecord?.signedPdfUrl || ''
  );
  const [govIdType, setGovIdType] = useState<GovIdType>(
    initialRecord?.govIdType || ''
  );
  const [govIdNumber, setGovIdNumber] = useState(
    initialRecord?.govIdNumber || ''
  );
  const [govIdDocumentUrl, setGovIdDocumentUrl] = useState(
    initialRecord?.govIdDocumentUrl || ''
  );
  const [residentialAddress, setResidentialAddress] = useState(
    initialRecord?.residentialAddress || ''
  );
  const [nokName, setNokName] = useState(initialRecord?.nokName || '');
  const [nokRelationship, setNokRelationship] = useState(
    initialRecord?.nokRelationship || ''
  );
  const [nokPhone, setNokPhone] = useState(initialRecord?.nokPhone || '');
  const [bankName, setBankName] = useState(initialRecord?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(
    initialRecord?.accountNumber || ''
  );
  const [accountHolderName, setAccountHolderName] = useState(
    initialRecord?.accountHolderName || ''
  );
  const [accountMismatchNote, setAccountMismatchNote] = useState(
    initialRecord?.accountMismatchNote || ''
  );

  const [isReopeningVerified, setIsReopeningVerified] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [wetSignUpload, setWetSignUpload] = useState<UploadState>({
    uploading: false,
    progress: 0,
    error: null,
    fileName: null,
  });
  const [govIdUpload, setGovIdUpload] = useState<UploadState>({
    uploading: false,
    progress: 0,
    error: null,
    fileName: null,
  });

  const wetSignInputRef = useRef<HTMLInputElement>(null);
  const govIdInputRef = useRef<HTMLInputElement>(null);

  const hydrateFromRecord = useCallback((rec: ContributorOnboardingRecord | null) => {
    setRecord(rec);
    if (!rec) return;
    setAcceptedWorkForHire(rec.acceptedWorkForHire);
    setAcceptedNda(rec.acceptedNda);
    setAcceptedSourceHonesty(rec.acceptedSourceHonesty);
    setAcceptedOnsiteRules(rec.acceptedOnsiteRules);
    setSignedLegalName(rec.signedLegalName || '');
    setSignedPdfUrl(rec.signedPdfUrl || '');
    setGovIdType(rec.govIdType || '');
    setGovIdNumber(rec.govIdNumber || '');
    setGovIdDocumentUrl(rec.govIdDocumentUrl || '');
    setResidentialAddress(rec.residentialAddress || '');
    setNokName(rec.nokName || '');
    setNokRelationship(rec.nokRelationship || '');
    setNokPhone(rec.nokPhone || '');
    setBankName(rec.bankName || '');
    setAccountNumber(rec.accountNumber || '');
    setAccountHolderName(rec.accountHolderName || '');
    setAccountMismatchNote(rec.accountMismatchNote || '');
  }, []);

  const profileUid = profile?.uid || null;

  const getAuthCreds = useCallback(async () => {
    try {
      const idToken = auth.currentUser
        ? await auth.currentUser.getIdToken()
        : null;
      return { idToken, fallbackUid: profileUid };
    } catch {
      return { idToken: null, fallbackUid: profileUid };
    }
  }, [profileUid]);

  const fetchOnboarding = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoading(true);
      setLoadError(null);
      try {
        const { idToken, fallbackUid } = await getAuthCreds();
        const res = await getMyContributorOnboarding(idToken, fallbackUid);
        if (!res.success) {
          setLoadError(res.error || 'Could not load your onboarding file.');
        } else {
          hydrateFromRecord(res.record);
          onRecordUpdated?.(res.record);
        }
      } catch (err: unknown) {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Could not load your onboarding file.'
        );
      } finally {
        setLoading(false);
      }
    },
    [getAuthCreds, hydrateFromRecord, onRecordUpdated]
  );

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const { idToken, fallbackUid } = await getAuthCreds();
        const res = await getMyContributorOnboarding(idToken, fallbackUid);
        if (!active) return;
        if (!res.success) {
          setLoadError(res.error || 'Could not load your onboarding file.');
        } else {
          hydrateFromRecord(res.record);
          onRecordUpdated?.(res.record);
        }
      } catch (err: unknown) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Could not load your onboarding file.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
    // Run once per signed-in user uid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileUid]);

  const visibleClauses = useMemo(() => {
    if (!record) return [];
    return AGREEMENT_CLAUSES.filter(
      (clause) => !clause.onSiteOnly || record.workMode === 'on_site'
    );
  }, [record]);

  const bankOptions = useMemo(() => {
    if (bankName && !NIGERIAN_BANKS.includes(bankName)) {
      return [bankName, ...NIGERIAN_BANKS];
    }
    return NIGERIAN_BANKS;
  }, [bankName]);

  const isVolunteer = record?.payoutMode === 'volunteer';
  const isLocked = record?.status === 'verified' && !isReopeningVerified;

  const showMismatchField = Boolean(
    !isVolunteer &&
      accountHolderName.trim() &&
      signedLegalName.trim() &&
      !doesAccountNameMatchLegal(accountHolderName, signedLegalName)
  );

  const selectedGovIdMeta = GOV_ID_OPTIONS.find((opt) => opt.value === govIdType);

  const getClauseChecked = (
    field:
      | 'acceptedWorkForHire'
      | 'acceptedNda'
      | 'acceptedSourceHonesty'
      | 'acceptedOnsiteRules'
  ): boolean => {
    if (field === 'acceptedWorkForHire') return acceptedWorkForHire;
    if (field === 'acceptedNda') return acceptedNda;
    if (field === 'acceptedSourceHonesty') return acceptedSourceHonesty;
    return acceptedOnsiteRules;
  };

  const setClauseChecked = (
    field:
      | 'acceptedWorkForHire'
      | 'acceptedNda'
      | 'acceptedSourceHonesty'
      | 'acceptedOnsiteRules',
    value: boolean
  ) => {
    if (field === 'acceptedWorkForHire') setAcceptedWorkForHire(value);
    else if (field === 'acceptedNda') setAcceptedNda(value);
    else if (field === 'acceptedSourceHonesty') setAcceptedSourceHonesty(value);
    else setAcceptedOnsiteRules(value);
  };

  const buildPayload = (): ContributorOnboardingFormInput => ({
    acceptedWorkForHire,
    acceptedNda,
    acceptedSourceHonesty,
    acceptedOnsiteRules,
    signedLegalName,
    signedPdfUrl: signedPdfUrl || null,
    govIdType,
    govIdNumber,
    govIdDocumentUrl,
    residentialAddress,
    nokName,
    nokRelationship,
    nokPhone,
    bankName: isVolunteer ? '' : bankName,
    accountNumber: isVolunteer ? '' : accountNumber,
    accountHolderName: isVolunteer ? '' : accountHolderName,
    accountMismatchNote: isVolunteer
      ? null
      : showMismatchField
        ? accountMismatchNote
        : null,
    reopenForEdit: isReopeningVerified,
  });

  const handleWetSignFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setWetSignUpload({
      uploading: true,
      progress: 0,
      error: null,
      fileName: file.name,
    });
    try {
      const url = await uploadComplianceFile(file, (pct) => {
        setWetSignUpload((prev) => ({ ...prev, progress: pct }));
      });
      setSignedPdfUrl(url);
      setWetSignUpload({
        uploading: false,
        progress: 100,
        error: null,
        fileName: file.name,
      });
    } catch (err: unknown) {
      setWetSignUpload({
        uploading: false,
        progress: 0,
        error: err instanceof Error ? err.message : 'Could not upload file.',
        fileName: null,
      });
    }
  };

  const handleGovIdFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setGovIdUpload({
      uploading: true,
      progress: 0,
      error: null,
      fileName: file.name,
    });
    try {
      const url = await uploadComplianceFile(file, (pct) => {
        setGovIdUpload((prev) => ({ ...prev, progress: pct }));
      });
      setGovIdDocumentUrl(url);
      setGovIdUpload({
        uploading: false,
        progress: 100,
        error: null,
        fileName: file.name,
      });
    } catch (err: unknown) {
      setGovIdUpload({
        uploading: false,
        progress: 0,
        error: err instanceof Error ? err.message : 'Could not upload file.',
        fileName: null,
      });
    }
  };

  const handleDownloadSignedReceipt = () => {
    if (!record) return;
    const text = buildSignedAgreementReceiptText(record);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (record.signedLegalName || record.fullName || 'contributor')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `foodnerve-agreement-${safeName || 'signed'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveDraft = async () => {
    setActionError(null);
    setActionSuccess(null);
    setSavingDraft(true);
    try {
      const { idToken, fallbackUid } = await getAuthCreds();
      const res = await saveMyContributorOnboardingDraft(
        buildPayload(),
        idToken,
        fallbackUid
      );
      if (!res.success || !res.record) {
        setActionError(res.error || 'Could not save your draft.');
        return;
      }
      hydrateFromRecord(res.record);
      onRecordUpdated?.(res.record);
      setIsReopeningVerified(false);
      setActionSuccess('Draft saved. You can finish and submit whenever ready.');
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Could not save your draft.'
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async () => {
    setActionError(null);
    setActionSuccess(null);

    if (!acceptedWorkForHire || !acceptedNda || !acceptedSourceHonesty) {
      setActionError('Please tick all three agreement boxes first.');
      return;
    }
    if (record?.workMode === 'on_site' && !acceptedOnsiteRules) {
      setActionError(
        'On-site contributors must tick the House Rules & Camera Consent box.'
      );
      return;
    }
    if (signedLegalName.trim().length < 3) {
      setActionError('Please type your full legal name to sign.');
      return;
    }
    if (!govIdType) {
      setActionError('Please pick your government ID type.');
      return;
    }
    if (!govIdNumber.trim()) {
      setActionError('Please enter your government ID number.');
      return;
    }
    if (!govIdDocumentUrl.trim()) {
      setActionError('Please upload a clear photo or PDF of your government ID.');
      return;
    }
    if (!residentialAddress.trim()) {
      setActionError('Please enter your home address.');
      return;
    }
    if (!nokName.trim() || !nokRelationship.trim() || !nokPhone.trim()) {
      setActionError(
        'Please fill in your Next-of-Kin name, relationship, and phone number.'
      );
      return;
    }
    if (!isVolunteer) {
      if (!bankName.trim()) {
        setActionError('Please pick your Nigerian bank or fintech.');
        return;
      }
      if (!/^\d{10}$/.test(accountNumber)) {
        setActionError('Account number (NUBAN) must be exactly 10 digits.');
        return;
      }
      if (!accountHolderName.trim()) {
        setActionError('Please enter the account holder name.');
        return;
      }
      if (showMismatchField && !accountMismatchNote.trim()) {
        setActionError(
          'Your bank name differs from your legal name. Add a short note explaining why.'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const { idToken, fallbackUid } = await getAuthCreds();
      const res = await submitMyContributorOnboarding(
        buildPayload(),
        idToken,
        fallbackUid
      );
      if (!res.success || !res.record) {
        setActionError(res.error || 'Could not submit your file.');
        return;
      }
      hydrateFromRecord(res.record);
      onRecordUpdated?.(res.record);
      setIsReopeningVerified(false);
      setActionSuccess(
        'Submitted! An admin will check your details and unlock your status soon.'
      );
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Could not submit your file.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          py: 8,
          gap: 2,
        }}
      >
        <CircularProgress size={32} sx={{ color: '#059669' }} />
        <Typography sx={{ fontSize: '0.88rem', color: '#64748b' }}>
          Loading your agreements and payout details...
        </Typography>
      </Box>
    );
  }

  if (loadError) {
    return (
      <Alert
        severity="error"
        sx={{ borderRadius: '14px' }}
        action={
          <Button
            color="inherit"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => void fetchOnboarding(true)}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            Retry
          </Button>
        }
      >
        {loadError}
      </Alert>
    );
  }

  if (!record) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          borderRadius: '20px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: '16px',
            bgcolor: alpha('#059669', 0.1),
            color: '#059669',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 2,
          }}
        >
          <VerifiedUserOutlinedIcon sx={{ fontSize: 30 }} />
        </Box>
        <Typography sx={{ fontWeight: 900, fontSize: '1.1rem', color: '#0f172a', mb: 1 }}>
          No contributor onboarding packet yet
        </Typography>
        <Typography sx={{ fontSize: '0.88rem', color: '#475569', maxWidth: 460, mx: 'auto', lineHeight: 1.55 }}>
          No contributor onboarding packet is linked to your account yet. Ask an admin to send your invite link from FoodNerve Writers Review.
        </Typography>
        {auth.currentUser?.email && (
          <Typography sx={{ fontSize: '0.78rem', color: '#64748b', mt: 1.5 }}>
            Signed in as <strong>{auth.currentUser.email}</strong>
          </Typography>
        )}
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={() => void fetchOnboarding(true)}
          sx={{
            mt: 2.5,
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 700,
            borderColor: '#cbd5e1',
            color: '#0f172a',
          }}
        >
          Check Again
        </Button>
      </Paper>
    );
  }

  const statusMeta = STATUS_META[record.status];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pb: 2 }}>
      {/* ── TOP STATUS BANNER ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: '18px',
          bgcolor: '#f8fafc',
          border: `1.5px solid ${alpha(statusMeta.hex, 0.3)}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Chip
              label={getStatusChipText(record.status)}
              size="small"
              sx={{
                fontWeight: 800,
                bgcolor: statusMeta.bgHex,
                color: statusMeta.hex,
                border: `1px solid ${alpha(statusMeta.hex, 0.25)}`,
              }}
            />
            <Chip
              label={getWorkModeLabel(record.workMode)}
              size="small"
              sx={{
                fontWeight: 700,
                bgcolor: '#e2e8f0',
                color: '#1e293b',
              }}
            />
            <Chip
              label={getPayoutModeLabel(record.payoutMode)}
              size="small"
              sx={{
                fontWeight: 700,
                bgcolor: alpha('#059669', 0.12),
                color: '#065f46',
              }}
            />
            {record.payoutRateNote && (
              <Chip
                label={record.payoutRateNote}
                size="small"
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  borderColor: '#cbd5e1',
                  color: '#334155',
                }}
              />
            )}
          </Stack>

          <Button
            size="small"
            startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
            onClick={() => void fetchOnboarding(true)}
            sx={{ textTransform: 'none', fontWeight: 700, color: '#475569' }}
          >
            Refresh
          </Button>
        </Box>

        {record.status === 'changes_requested' && record.adminReviewNote && (
          <Alert
            severity="warning"
            icon={<WarningAmberOutlinedIcon />}
            sx={{ borderRadius: '12px', fontWeight: 600 }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: '0.84rem', mb: 0.3 }}>
              Admin asked for a quick fix:
            </Typography>
            <Typography sx={{ fontSize: '0.84rem' }}>
              {record.adminReviewNote}
            </Typography>
          </Alert>
        )}

        {record.status === 'submitted' && (
          <Alert severity="info" sx={{ borderRadius: '12px' }}>
            Your file is under admin review. You can still update details below if you spot a mistake.
          </Alert>
        )}

        {record.status === 'verified' && !isReopeningVerified && (
          <Alert
            severity="success"
            icon={<LockOutlinedIcon />}
            sx={{ borderRadius: '12px', alignItems: 'center' }}
            action={
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                startIcon={<EditOutlinedIcon />}
                onClick={() => setIsReopeningVerified(true)}
                sx={{
                  borderRadius: '8px',
                  fontWeight: 800,
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Update Details &amp; Re-Verify
              </Button>
            }
          >
            <Typography sx={{ fontWeight: 800, fontSize: '0.86rem' }}>
              {isVolunteer
                ? 'Your contributor file is verified.'
                : 'Verified & Payout Unlocked.'}
            </Typography>
            <Typography sx={{ fontSize: '0.8rem' }}>
              Your form is locked so nothing changes by accident.
            </Typography>
          </Alert>
        )}

        {isReopeningVerified && (
          <Alert
            severity="info"
            sx={{ borderRadius: '12px' }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setIsReopeningVerified(false);
                  hydrateFromRecord(record);
                }}
                sx={{ fontWeight: 700, textTransform: 'none' }}
              >
                Cancel
              </Button>
            }
          >
            Editing unlocked. Saving or submitting will ask an admin to re-check your file.
          </Alert>
        )}
      </Paper>

      {/* ── PART 1: AGREEMENTS & LEGAL E-SIGNATURE ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: '18px',
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Part 1 of {isVolunteer ? 2 : 3}
          </Typography>
          <Typography sx={{ fontWeight: 900, fontSize: '1.08rem', color: '#0f172a' }}>
            Agreements &amp; E-Signature
          </Typography>
          <Typography sx={{ fontSize: '0.84rem', color: '#64748b', mt: 0.3 }}>
            Tap each card to read the short rules. Tick every box to agree.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {visibleClauses.map((clause) => {
            const checked = getClauseChecked(clause.field);
            return (
              <Accordion
                key={clause.id}
                disableGutters
                elevation={0}
                sx={{
                  border: `1px solid ${checked ? alpha('#059669', 0.45) : '#e2e8f0'}`,
                  borderRadius: '12px !important',
                  bgcolor: checked ? alpha('#059669', 0.03) : '#f8fafc',
                  '&:before': { display: 'none' },
                  overflow: 'hidden',
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1, width: '100%' }}>
                    <CheckCircleOutlinedIcon
                      sx={{
                        fontSize: 20,
                        color: checked ? '#059669' : '#94a3b8',
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
                        {clause.title}
                      </Typography>
                      <Typography sx={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {clause.summary}
                      </Typography>
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails sx={{ pt: 0, pb: 2, px: 2.5 }}>
                  <Box
                    component="ul"
                    sx={{ m: 0, pl: 2.2, display: 'flex', flexDirection: 'column', gap: 0.7 }}
                  >
                    {clause.fullText.map((line, idx) => (
                      <Typography
                        key={idx}
                        component="li"
                        sx={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}
                      >
                        {line}
                      </Typography>
                    ))}
                  </Box>
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Box>

        <Box
          sx={{
            p: 2,
            borderRadius: '14px',
            bgcolor: '#f8fafc',
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
          }}
        >
          {visibleClauses.map((clause) => (
            <FormControlLabel
              key={`check-${clause.id}`}
              disabled={isLocked}
              control={
                <Checkbox
                  checked={getClauseChecked(clause.field)}
                  onChange={(e) => setClauseChecked(clause.field, e.target.checked)}
                  sx={{
                    color: '#64748b',
                    '&.Mui-checked': { color: '#059669' },
                  }}
                />
              }
              label={
                <Typography sx={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>
                  {clause.shortLabel}
                </Typography>
              }
            />
          ))}
        </Box>

        <TextField
          label="Type Your Full Legal Name to Sign"
          placeholder="Example: Chinedu Okafor"
          value={signedLegalName}
          onChange={(e) => setSignedLegalName(e.target.value)}
          disabled={isLocked}
          fullWidth
          helperText="Use your exact name as shown on your government ID."
          slotProps={{
            input: { sx: { borderRadius: '12px' } },
          }}
        />

        {/* Optional wet-signed PDF upload */}
        <Box
          sx={{
            p: 2,
            borderRadius: '14px',
            bgcolor: '#f8fafc',
            border: '1px dashed #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '0.86rem', color: '#0f172a' }}>
                Wet-Signed Copy (Optional)
              </Typography>
              <Typography sx={{ fontSize: '0.76rem', color: '#64748b' }}>
                Upload a signed PDF or clear photo if you signed on paper (max 10MB).
              </Typography>
            </Box>
            <input
              ref={wetSignInputRef}
              type="file"
              hidden
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={handleWetSignFileChange}
            />
            <Button
              variant="outlined"
              size="small"
              disabled={isLocked || wetSignUpload.uploading}
              startIcon={<CloudUploadOutlinedIcon />}
              onClick={() => wetSignInputRef.current?.click()}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                borderColor: '#cbd5e1',
                color: '#0f172a',
              }}
            >
              {signedPdfUrl ? 'Replace File' : 'Upload Signed PDF'}
            </Button>
          </Box>

          {wetSignUpload.uploading && (
            <Box>
              <LinearProgress
                variant="determinate"
                value={wetSignUpload.progress}
                sx={{ height: 6, borderRadius: 3 }}
              />
              <Typography sx={{ fontSize: '0.72rem', color: '#64748b', mt: 0.4 }}>
                Uploading {wetSignUpload.fileName}... {wetSignUpload.progress}%
              </Typography>
            </Box>
          )}
          {wetSignUpload.error && (
            <Alert severity="error" sx={{ borderRadius: '10px', py: 0.3 }}>
              {wetSignUpload.error}
            </Alert>
          )}
          {signedPdfUrl && !wetSignUpload.uploading && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                icon={<DescriptionOutlinedIcon sx={{ fontSize: 16 }} />}
                label="Signed file uploaded"
                size="small"
                sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700 }}
              />
              <Button
                size="small"
                href={signedPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Open File
              </Button>
              {!isLocked && (
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteOutlinedIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setSignedPdfUrl('')}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Remove
                </Button>
              )}
            </Stack>
          )}
        </Box>

        {record.signedAt && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, pt: 0.5 }}>
            <Typography sx={{ fontSize: '0.78rem', color: '#64748b' }}>
              Signed on {new Date(record.signedAt).toLocaleString()}
              {record.signedLegalName ? ` by ${record.signedLegalName}` : ''}
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadOutlinedIcon />}
              onClick={handleDownloadSignedReceipt}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                borderColor: '#059669',
                color: '#059669',
              }}
            >
              Download Signed Copy (.txt)
            </Button>
          </Box>
        )}
      </Paper>

      {/* ── PART 2: IDENTITY, ADDRESS & NEXT-OF-KIN ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: '18px',
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 2.2,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Part 2 of {isVolunteer ? 2 : 3}
          </Typography>
          <Typography sx={{ fontWeight: 900, fontSize: '1.08rem', color: '#0f172a' }}>
            Identity, Address &amp; Next-of-Kin
          </Typography>
          <Typography sx={{ fontSize: '0.84rem', color: '#64748b', mt: 0.3 }}>
            We keep your ID private and only use it to verify who you are.
          </Typography>
        </Box>

        {record.schoolAgeProofUrl && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: '12px',
              bgcolor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Chip
              icon={<CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />}
              label="School/Age proof imported from your writer application"
              size="small"
              sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700 }}
            />
            <Button
              size="small"
              href={record.schoolAgeProofUrl}
              target="_blank"
              rel="noopener noreferrer"
              endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
              sx={{ textTransform: 'none', fontWeight: 800, color: '#15803d' }}
            >
              View Existing School/Age Proof
            </Button>
          </Box>
        )}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <FormControl fullWidth disabled={isLocked}>
            <InputLabel id="gov-id-type-label">Government ID Type</InputLabel>
            <Select
              labelId="gov-id-type-label"
              label="Government ID Type"
              value={govIdType}
              onChange={(e) => setGovIdType(e.target.value as GovIdType)}
              sx={{ borderRadius: '12px' }}
            >
              {GOV_ID_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="ID Number"
            value={govIdNumber}
            onChange={(e) => setGovIdNumber(e.target.value)}
            disabled={isLocked}
            fullWidth
            helperText={selectedGovIdMeta?.hint || 'Enter the number printed on your ID.'}
            slotProps={{
              input: { sx: { borderRadius: '12px' } },
            }}
          />
        </Box>

        {/* Gov ID Uploader */}
        <Box
          sx={{
            p: 2,
            borderRadius: '14px',
            bgcolor: '#f8fafc',
            border: `1px dashed ${govIdDocumentUrl ? '#059669' : '#cbd5e1'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                Upload Government ID Photo or PDF *
              </Typography>
              <Typography sx={{ fontSize: '0.76rem', color: '#64748b' }}>
                JPG, PNG, WebP, or PDF (max 10MB). Make sure all text is easy to read.
              </Typography>
            </Box>
            <input
              ref={govIdInputRef}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleGovIdFileChange}
            />
            <Button
              variant="contained"
              size="small"
              disabled={isLocked || govIdUpload.uploading}
              startIcon={<CloudUploadOutlinedIcon />}
              onClick={() => govIdInputRef.current?.click()}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 800,
                bgcolor: '#0f172a',
                '&:hover': { bgcolor: '#1e293b' },
              }}
            >
              {govIdDocumentUrl ? 'Replace ID File' : 'Upload ID File'}
            </Button>
          </Box>

          {govIdUpload.uploading && (
            <Box>
              <LinearProgress
                variant="determinate"
                value={govIdUpload.progress}
                sx={{ height: 6, borderRadius: 3 }}
              />
              <Typography sx={{ fontSize: '0.72rem', color: '#64748b', mt: 0.4 }}>
                Uploading {govIdUpload.fileName}... {govIdUpload.progress}%
              </Typography>
            </Box>
          )}
          {govIdUpload.error && (
            <Alert severity="error" sx={{ borderRadius: '10px', py: 0.3 }}>
              {govIdUpload.error}
            </Alert>
          )}
          {govIdDocumentUrl && !govIdUpload.uploading && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                icon={<CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />}
                label="Government ID uploaded"
                size="small"
                sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700 }}
              />
              <Button
                size="small"
                href={govIdDocumentUrl}
                target="_blank"
                rel="noopener noreferrer"
                endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Open Uploaded ID
              </Button>
              {!isLocked && (
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteOutlinedIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setGovIdDocumentUrl('')}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Remove
                </Button>
              )}
            </Stack>
          )}
        </Box>

        <TextField
          label="Home Address (Residential Address) *"
          placeholder="Street, area, city, and state"
          value={residentialAddress}
          onChange={(e) => setResidentialAddress(e.target.value)}
          disabled={isLocked}
          fullWidth
          multiline
          minRows={2}
          slotProps={{
            input: { sx: { borderRadius: '12px' } },
          }}
        />

        <Divider />

        <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
          Next-of-Kin (Emergency Contact)
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
          <TextField
            label="Full Name *"
            value={nokName}
            onChange={(e) => setNokName(e.target.value)}
            disabled={isLocked}
            fullWidth
            slotProps={{ input: { sx: { borderRadius: '12px' } } }}
          />
          <TextField
            label="Relationship *"
            placeholder="Parent, Sibling, Spouse"
            value={nokRelationship}
            onChange={(e) => setNokRelationship(e.target.value)}
            disabled={isLocked}
            fullWidth
            slotProps={{ input: { sx: { borderRadius: '12px' } } }}
          />
          <TextField
            label="Phone Number *"
            placeholder="080..."
            value={nokPhone}
            onChange={(e) => setNokPhone(e.target.value)}
            disabled={isLocked}
            fullWidth
            slotProps={{ input: { sx: { borderRadius: '12px' } } }}
          />
        </Box>
      </Paper>

      {/* ── PART 3: NIGERIAN BANK PAYOUT ACCOUNT ── */}
      {isVolunteer ? (
        <Alert
          severity="info"
          icon={<AccountBalanceOutlinedIcon />}
          sx={{ borderRadius: '14px' }}
        >
          You are on the <strong>Volunteer / Custom</strong> track. No bank account is needed right now.
        </Alert>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            borderRadius: '18px',
            bgcolor: '#ffffff',
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: 2.2,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Part 3 of 3
            </Typography>
            <Typography sx={{ fontWeight: 900, fontSize: '1.08rem', color: '#0f172a' }}>
              Nigerian Bank Payout Account
            </Typography>
            <Typography sx={{ fontSize: '0.84rem', color: '#64748b', mt: 0.3 }}>
              Enter the Nigerian bank or fintech account where we should pay you.
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <Autocomplete
              options={bankOptions}
              value={bankName || null}
              onChange={(_, val) => setBankName(val || '')}
              disabled={isLocked}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Bank or Fintech Name *"
                  placeholder="Search bank name..."
                />
              )}
            />

            <TextField
              label="Account Number (NUBAN) *"
              value={accountNumber}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                setAccountNumber(digitsOnly);
              }}
              disabled={isLocked}
              fullWidth
              helperText={`${accountNumber.length} / 10 digits`}
              error={accountNumber.length > 0 && accountNumber.length < 10}
              slotProps={{
                htmlInput: { inputMode: 'numeric', maxLength: 10 },
                input: { sx: { borderRadius: '12px' } },
              }}
            />
          </Box>

          <TextField
            label="Account Holder Name *"
            placeholder="Name shown on your bank app"
            value={accountHolderName}
            onChange={(e) => setAccountHolderName(e.target.value)}
            disabled={isLocked}
            fullWidth
            helperText="Should match your legal name above when possible."
            slotProps={{
              input: { sx: { borderRadius: '12px' } },
            }}
          />

          {showMismatchField && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Alert severity="warning" sx={{ borderRadius: '12px' }}>
                Your bank account name differs from your legal name ({signedLegalName}). Please tell us why so our team can approve payouts safely.
              </Alert>
              <TextField
                label="Why is the account name different? *"
                placeholder="Example: Paid into my parent's account because I am under 18."
                value={accountMismatchNote}
                onChange={(e) => setAccountMismatchNote(e.target.value)}
                disabled={isLocked}
                fullWidth
                multiline
                minRows={2}
                slotProps={{
                  input: { sx: { borderRadius: '12px' } },
                }}
              />
            </Box>
          )}
        </Paper>
      )}

      {/* ── FEEDBACK ALERTS & ACTIONS ── */}
      {actionError && (
        <Alert severity="error" sx={{ borderRadius: '12px' }}>
          {actionError}
        </Alert>
      )}
      {actionSuccess && (
        <Alert severity="success" sx={{ borderRadius: '12px' }}>
          {actionSuccess}
        </Alert>
      )}

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'flex-end', pt: 0.5 }}
      >
        <Button
          variant="outlined"
          disabled={isLocked || savingDraft || submitting || govIdUpload.uploading || wetSignUpload.uploading}
          onClick={() => void handleSaveDraft()}
          sx={{
            borderRadius: '12px',
            px: 3,
            py: 1.2,
            fontWeight: 800,
            textTransform: 'none',
            borderColor: '#cbd5e1',
            color: '#0f172a',
          }}
        >
          {savingDraft ? 'Saving...' : 'Save Draft'}
        </Button>

        <Button
          variant="contained"
          disabled={isLocked || savingDraft || submitting || govIdUpload.uploading || wetSignUpload.uploading}
          onClick={() => void handleSubmit()}
          sx={{
            borderRadius: '12px',
            px: 3.5,
            py: 1.2,
            fontWeight: 800,
            textTransform: 'none',
            bgcolor: '#059669',
            '&:hover': { bgcolor: '#047857' },
          }}
        >
          {submitting ? 'Submitting...' : 'Submit for Verification'}
        </Button>
      </Stack>
    </Box>
  );
}
