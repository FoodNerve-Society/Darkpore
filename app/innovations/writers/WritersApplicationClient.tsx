'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    Box,
    Container,
    Typography,
    LinearProgress,
    CircularProgress,
    Collapse,
    Dialog,
    DialogContent,
    Alert,
    alpha,
    keyframes,
} from '@mui/material';
import {
    Check,
    CheckCircle2,
    Upload,
    Plus,
    Trash2,
    RotateCcw,
    AlertCircle,
    Calendar,
    ChevronDown,
    ChevronUp,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import PremiumTextField from '@/components/PremiumTextField';
import { PremiumDropdown, type PremiumDropdownOption } from '@/components/PremiumDropdown';
import PremiumDatePicker from '@/components/PremiumDatePicker';
import PremiumSwitch from '@/components/PremiumSwitch';
import PremiumButton from '@/components/PremiumButton';
import InlineVideoRecorder from './InlineVideoRecorder';
import WriterOptOutSheet from './WriterOptOutSheet';
import {
    submitWriterApplication,
    saveWriterApplicationDraft,
    getWriterApplicationDraft,
    sendWriterReferralInvite,
    reopenWriterApplicationDraft,
    type WriterRoleTrack,
    type WriterPlannedDuration,
    type WriterConfirmedPerks,
    type WriterReferralInput,
    type WritersLiveStatus,
    type SaveWriterDraftInput,
} from '@/lib/actions/writers';
import {
    getNextVirtualMeetingLabel,
    WRITER_MIN_AGE,
    WRITER_MAX_AGE,
    computeExactAgeFromDob,
    WRITER_WITHDRAW_REASON_OPTIONS,
    parseWithdrawReason,
    type WriterWithdrawReasonCode,
} from '@/lib/writers/draftStages';

const BRAND = '#1B5E20';
const INK = '#111827';
const MUTED = '#6B7280';
const BORDER = 'rgba(17, 24, 39, 0.09)';
const AMBER = '#B45309';
const DANGER = '#DC2626';
const DRAFT_STORAGE_KEY = 'foodnerve_writers_application_draft_v1';
const SUBMITTED_TOKEN_KEY = 'foodnerve_writers_submitted_token_v1';

const livePulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.55); }
  70% { box-shadow: 0 0 0 7px rgba(22, 163, 74, 0); }
  100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
`;

const slideInFromRight = keyframes`
  from {
    opacity: 0;
    transform: translate3d(38%, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
`;

const slideInFromLeft = keyframes`
  from {
    opacity: 0;
    transform: translate3d(-38%, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
`;

function formatReviewedAgo(iso: string | null | undefined): string {
    if (!iso) return 'recently';
    const diffMs = Date.now() - new Date(iso).getTime();
    if (!Number.isFinite(diffMs) || diffMs < 0) return 'just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 2) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

function WhatsAppLogo({ size = 19 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flexShrink: 0 }}>
            <path
                fill="#25D366"
                d="M16 3C8.82 3 3 8.82 3 16c0 2.31.6 4.56 1.75 6.55L3 29l6.62-1.73A12.95 12.95 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
            />
            <path
                fill="#FFFFFF"
                d="M22.21 19.34c-.34-.17-2.01-.99-2.32-1.1-.31-.12-.54-.17-.77.17-.23.34-.88 1.1-1.08 1.33-.2.23-.4.26-.74.09-.34-.17-1.44-.53-2.74-1.69-1.01-.9-1.7-2.01-1.9-2.35-.2-.34-.02-.52.15-.69.15-.15.34-.4.51-.6.17-.2.23-.34.34-.57.11-.23.06-.43-.03-.6-.09-.17-.77-1.85-1.05-2.53-.28-.67-.56-.58-.77-.59h-.66c-.23 0-.6.08-.91.43-.31.34-1.2 1.17-1.2 2.86s1.23 3.31 1.4 3.54c.17.23 2.42 3.69 5.86 5.18.82.35 1.46.56 1.96.72.82.26 1.57.22 2.16.13.66-.1 2.01-.82 2.29-1.61.28-.79.28-1.47.2-1.61-.09-.15-.31-.23-.65-.4z"
            />
        </svg>
    );
}

const WHATSAPP_HELP_URL =
    'https://wa.me/2349050737183?text=' +
    encodeURIComponent('Hi FoodNerve team, I have a question about the Writers Residency.');

const TRACK_OPTIONS: PremiumDropdownOption<WriterRoleTrack>[] = [
    {
        id: 'student_writer',
        label: 'Student Writer',
        secondaryLabel: 'Student at a higher institution within Lagos',
    },
    {
        id: 'staff_writer',
        label: 'Staff Writer',
        secondaryLabel: 'Recent graduate or full-time editorial contributor',
    },
];

const GENDER_OPTIONS: PremiumDropdownOption<string>[] = [
    { id: 'Male', label: 'Male' },
    { id: 'Female', label: 'Female' },
    { id: 'Other', label: 'Other' },
];

const UNIVERSITY_OPTIONS: PremiumDropdownOption<string>[] = [
    { id: 'UNILAG', label: 'UNILAG', secondaryLabel: 'University of Lagos' },
    { id: 'LASU', label: 'LASU', secondaryLabel: 'Lagos State University' },
    { id: 'LASUSTECH', label: 'LASUSTECH', secondaryLabel: 'Lagos State University of Science & Technology' },
    { id: 'Other', label: 'Other university' },
];

const LEVEL_OPTIONS: PremiumDropdownOption<string>[] = [
    { id: 'Year 1', label: 'Year 1' },
    { id: 'Year 2', label: 'Year 2' },
    { id: 'Year 3', label: 'Year 3' },
    { id: 'Year 4', label: 'Year 4' },
    { id: 'Year 5', label: 'Year 5' },
    { id: 'Recent Graduate', label: 'Recent Graduate' },
];

const YES_NO_OPTIONS: PremiumDropdownOption<'yes' | 'no'>[] = [
    { id: 'yes', label: 'Yes' },
    { id: 'no', label: 'No' },
];

const DURATION_OPTIONS: PremiumDropdownOption<WriterPlannedDuration>[] = [
    { id: '1_week', label: '1 week', secondaryLabel: 'Minimum on-site sprint' },
    { id: '2_weeks', label: '2 weeks' },
    { id: '3_weeks', label: '3 weeks' },
    { id: '4_weeks', label: '4 weeks' },
    { id: '4_plus_weeks', label: '4+ weeks (Open to Staff Writer retention)' },
];

const VIDEO_METHOD_OPTIONS: PremiumDropdownOption<'record' | 'upload' | 'link'>[] = [
    {
        id: 'record',
        label: 'Record now using your camera',
        secondaryLabel: 'Stay on this page and record directly in your browser',
    },
    {
        id: 'upload',
        label: 'Upload video file (MP4 / MOV / WEBM, max 50 MB)',
    },
    {
        id: 'link',
        label: 'Paste Google Drive / YouTube Unlisted link',
    },
];

const PERK_ITEMS: { key: keyof WriterConfirmedPerks; title: string; detail: string }[] = [
    {
        key: 'weeklyPayFriday',
        title: '₦25,000/week — paid weekly',
        detail: 'Paid weekly after your work is reviewed and verified (including weekend review sessions).',
    },
    {
        key: 'onsiteIkoroduWeekendsFree',
        title: 'On-site in Ikorodu — 5 days a week (flexible, weekends included)',
        detail: 'Work 5 days a week on-site with 2 days off. Your 5 days can include Saturday and Sunday — convenient for weekend reviews with the lead doctor and for writers freer on weekends.',
    },
    {
        key: 'sharedFlatSolarStarlink',
        title: 'Rent-free shared apartment with 24/7 solar & Starlink',
        detail: 'Accommodation, Starlink internet, and solar electricity are provided.',
    },
    {
        key: 'selfCateredKitchen',
        title: 'Self-catered kitchen (no meals or cook provided)',
        detail: 'Apartments have equipped kitchens where you prepare your own foodstuffs.',
    },
    {
        key: 'bookSprintToRetainedAndAmbassador',
        title: 'Book sprint → Retained FoodNerve writer & Ambassador path',
        detail: 'Starts on a paid book sprint (work-for-hire with named credit); top writers are retained for regular articles.',
    },
];

interface ReferralDraftRow {
    id: string;
    friendName: string;
    friendWhatsapp: string;
    friendEmail: string;
    inviteStatus: 'recorded' | 'email_sent';
    sending: boolean;
    error: string | null;
    note: string | null;
}

function countWords(text: string): number {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidHttpUrl(url: string): boolean {
    try {
        const parsed = new URL(url.trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function formatNigeriaWhatsAppLink(phone: string, message: string): string {
    const digits = phone.replace(/\D/g, '');
    let normalized = digits;
    if (digits.startsWith('0') && digits.length === 11) {
        normalized = `234${digits.slice(1)}`;
    } else if (digits.length === 10 && /^[789]/.test(digits)) {
        normalized = `234${digits}`;
    }
    const encoded = encodeURIComponent(message);
    return normalized.length >= 10
        ? `https://wa.me/${normalized}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;
}

function uploadWithProgress(
    uploadUrl: string,
    file: File,
    contentType: string,
    onProgress: (pct: number) => void
): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl, true);
        xhr.setRequestHeader('Content-Type', contentType || file.type || 'application/octet-stream');
        xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
                onProgress(Math.round((evt.loaded / evt.total) * 100));
            }
        };
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                onProgress(100);
                resolve();
            } else {
                reject(new Error(`Upload failed (${xhr.status})`));
            }
        };
        xhr.onerror = () => reject(new Error('Network or CORS error during direct upload'));
        xhr.onabort = () => reject(new Error('Upload cancelled'));
        xhr.send(file);
    });
}

function uploadToCloudinaryWithProgress(
    uploadUrl: string,
    file: File,
    params: { apiKey: string; timestamp: number; signature: string; folder: string },
    onProgress: (pct: number) => void
): Promise<string> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', params.apiKey);
        formData.append('timestamp', String(params.timestamp));
        formData.append('signature', params.signature);
        formData.append('folder', params.folder);

        xhr.open('POST', uploadUrl, true);
        xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
                onProgress(Math.round((evt.loaded / evt.total) * 100));
            }
        };
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const parsed = JSON.parse(xhr.responseText) as { secure_url?: string };
                    if (!parsed.secure_url) {
                        reject(new Error('Cloudinary did not return a file URL.'));
                        return;
                    }
                    onProgress(100);
                    resolve(parsed.secure_url);
                } catch {
                    reject(new Error('Invalid response from upload service.'));
                }
            } else {
                let errMsg = `Upload failed (${xhr.status})`;
                try {
                    const parsedErr = JSON.parse(xhr.responseText) as { error?: { message?: string } };
                    if (parsedErr?.error?.message) errMsg = parsedErr.error.message;
                } catch {}
                reject(new Error(errMsg));
            }
        };
        xhr.onerror = () => reject(new Error('Network error during video/file upload'));
        xhr.onabort = () => reject(new Error('Upload cancelled'));
        xhr.send(formData);
    });
}

function renderCleanDropdownOption(opt: PremiumDropdownOption<any>, isSelected: boolean) {
    return (
        <Box
            sx={{
                px: 1.5,
                py: 1.15,
                borderRadius: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
                bgcolor: isSelected ? alpha(BRAND, 0.08) : 'transparent',
                border: `1.5px solid ${isSelected ? alpha(BRAND, 0.32) : 'transparent'}`,
                transition: 'background-color 0.15s ease',
                '&:hover': { bgcolor: alpha(BRAND, 0.07) },
            }}
        >
            <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontWeight: isSelected ? 700 : 600,
                        fontSize: '0.9rem',
                        color: isSelected ? BRAND : INK,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {opt.label}
                </Typography>
                {opt.secondaryLabel && (
                    <Typography
                        sx={{
                            fontFamily: plusJakartaSans.style.fontFamily,
                            fontSize: '0.76rem',
                            color: MUTED,
                            mt: 0.2,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {opt.secondaryLabel}
                    </Typography>
                )}
            </Box>
            {isSelected && (
                <Box
                    sx={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        bgcolor: BRAND,
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                >
                    <Check size={12} strokeWidth={3} />
                </Box>
            )}
        </Box>
    );
}

function QuestionCard({
    title,
    required = true,
    filled = false,
    helper,
    rightMeta,
    children,
}: {
    title: string;
    required?: boolean;
    filled?: boolean;
    helper?: string;
    rightMeta?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <Box
            sx={{
                bgcolor: filled ? '#EDF7ED' : '#FFFFFF',
                border: `1.5px solid ${filled ? 'rgba(27, 94, 32, 0.34)' : 'rgba(17, 24, 39, 0.10)'}`,
                borderRadius: '18px',
                p: { xs: 2.5, sm: 3.25 },
                boxShadow: filled
                    ? '0 3px 14px rgba(27, 94, 32, 0.07)'
                    : '0 2px 10px rgba(17, 24, 39, 0.035)',
                transition: 'background-color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    mb: helper ? 0.5 : 1.75,
                }}
            >
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontSize: '0.98rem',
                        fontWeight: 600,
                        color: INK,
                        lineHeight: 1.45,
                    }}
                >
                    {title}
                    {required && (
                        <Box component="span" sx={{ color: DANGER, ml: 0.5 }}>
                            *
                        </Box>
                    )}
                </Typography>

                {rightMeta}
            </Box>

            {helper && (
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontSize: '0.84rem',
                        color: MUTED,
                        lineHeight: 1.5,
                        mb: 1.75,
                    }}
                >
                    {helper}
                </Typography>
            )}

            {children}
        </Box>
    );
}

export default function WritersApplicationClient({
    liveStatus,
}: {
    liveStatus?: WritersLiveStatus;
}) {
    const formTopRef = useRef<HTMLDivElement | null>(null);
    const [page, setPage] = useState<number>(1);
    const [slideDirection, setSlideDirection] = useState<'forward' | 'backward'>('forward');
    const [hasNavigated, setHasNavigated] = useState<boolean>(false);
    const [perksOpen, setPerksOpen] = useState<boolean>(false);

    // Page 1 — Profile & Campus (no preselected defaults)
    const [roleTrack, setRoleTrack] = useState<WriterRoleTrack | ''>('');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [whatsappPhone, setWhatsappPhone] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [gender, setGender] = useState('');
    const [universityOption, setUniversityOption] = useState('');
    const [customUniversity, setCustomUniversity] = useState('');
    const [academicLevel, setAcademicLevel] = useState('');
    const [fieldOfStudy, setFieldOfStudy] = useState('');
    const [lastCgpa, setLastCgpa] = useState('');
    const [interestedAmbassador, setInterestedAmbassador] = useState(false);

    // Page 2 — Fit & Voice (no preselected defaults)
    const [collaborationScore, setCollaborationScore] = useState<number | null>(null);
    const [hasLaptopOption, setHasLaptopOption] = useState<'yes' | 'no' | ''>('');
    const [writingExperience, setWritingExperience] = useState('');
    const [personalAntiAiText, setPersonalAntiAiText] = useState('');
    const [personalAntiAiPasted, setPersonalAntiAiPasted] = useState(false);

    // Page 3 — Schedule, Audition & Proof (no preselected defaults)
    const [availableStartDate, setAvailableStartDate] = useState('');
    const [plannedDuration, setPlannedDuration] = useState<WriterPlannedDuration | ''>('');
    const [flatmateOption, setFlatmateOption] = useState<'yes' | 'no' | ''>('');
    const [boyStoryText, setBoyStoryText] = useState('');
    const [boyStoryPasted, setBoyStoryPasted] = useState(false);
    const [aiFounderSearchText, setAiFounderSearchText] = useState('');

    // Video & Proof (no preselected submission method)
    const [videoTab, setVideoTab] = useState<'record' | 'upload' | 'link' | ''>('');
    const [videoUrl, setVideoUrl] = useState('');
    const [videoFileName, setVideoFileName] = useState('');
    const [videoUploading, setVideoUploading] = useState(false);
    const [videoProgress, setVideoProgress] = useState(0);
    const [videoError, setVideoError] = useState<string | null>(null);

    const [schoolAgeProofUrl, setSchoolAgeProofUrl] = useState('');
    const [proofFileName, setProofFileName] = useState('');
    const [proofUploading, setProofUploading] = useState(false);
    const [proofProgress, setProofProgress] = useState(0);
    const [proofError, setProofError] = useState<string | null>(null);

    // Optional referrals
    const [referrals, setReferrals] = useState<ReferralDraftRow[]>([]);

    // Page 4 — Perks & Confirmation
    const [confirmedPerks, setConfirmedPerks] = useState<WriterConfirmedPerks>({
        weeklyPayFriday: false,
        onsiteIkoroduWeekendsFree: false,
        sharedFlatSolarStarlink: false,
        selfCateredKitchen: false,
        bookSprintToRetainedAndAmbassador: false,
    });

    const [pageError, setPageError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submittedApplicationId, setSubmittedApplicationId] = useState<string | null>(null);

    // Progressive draft saving & localStorage resume state
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [resumedDraft, setResumedDraft] = useState(false);
    const hydratedRef = useRef(false);
    const draftIdRef = useRef<string | null>(null);
    const draftTokenRef = useRef<string | null>(null);
    const [draftCredentials, setDraftCredentials] = useState<{
        applicationId: string;
        draftToken: string;
    } | null>(null);
    const saveInFlightRef = useRef(false);
    const pendingSaveRef = useRef(false);
    const submittedRef = useRef(false);
    const withdrawnRef = useRef(false);
    const [withdrawnState, setWithdrawnState] = useState<{
        reason: string | null;
        futureBatchOk: boolean | null;
    } | null>(null);
    const [optOutDialogOpen, setOptOutDialogOpen] = useState(false);
    const [optOutInitialReason, setOptOutInitialReason] = useState<
        Exclude<WriterWithdrawReasonCode, 'closed_by_reviewer'> | undefined
    >(undefined);
    const [reopening, setReopening] = useState(false);
    const [reopenError, setReopenError] = useState<string | null>(null);
    const [isMobileInputFocused, setIsMobileInputFocused] = useState(false);
    const debounceTimerRef = useRef<number | null>(null);

    const setDraftCreds = useCallback((id: string | null, token: string | null) => {
        draftIdRef.current = id;
        draftTokenRef.current = token;
        setDraftCredentials(id && token ? { applicationId: id, draftToken: token } : null);
    }, []);

    useEffect(() => {
        submittedRef.current = Boolean(submittedApplicationId);
    }, [submittedApplicationId]);

    useEffect(() => {
        const isTextInput = (el: EventTarget | null): boolean => {
            if (!(el instanceof HTMLElement)) return false;
            return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA';
        };
        const handleFocusIn = (e: FocusEvent) => {
            if (window.innerWidth < 768 && isTextInput(e.target)) {
                setIsMobileInputFocused(true);
            }
        };
        const handleFocusOut = () => {
            window.setTimeout(() => {
                if (window.innerWidth >= 768 || !isTextInput(document.activeElement)) {
                    setIsMobileInputFocused(false);
                }
            }, 60);
        };
        document.addEventListener('focusin', handleFocusIn);
        document.addEventListener('focusout', handleFocusOut);
        return () => {
            document.removeEventListener('focusin', handleFocusIn);
            document.removeEventListener('focusout', handleFocusOut);
        };
    }, []);

    const videoMethod: 'r2_upload' | 'google_drive' | 'external_link' | '' = useMemo(() => {
        if (videoTab === 'record' || videoTab === 'upload') return 'r2_upload';
        if (videoTab === 'link') {
            const lower = videoUrl.toLowerCase();
            return lower.includes('drive.google.com') || lower.includes('docs.google.com') || !lower
                ? 'google_drive'
                : 'external_link';
        }
        return '';
    }, [videoTab, videoUrl]);

    const resolvedUniversity =
        universityOption === 'Other'
            ? customUniversity.trim() || 'Other'
            : universityOption;

    const currentDraftPayload: SaveWriterDraftInput = useMemo(
        () => ({
            currentPage: page,
            roleTrack,
            fullName,
            email,
            whatsappPhone,
            dateOfBirth,
            gender,
            university: resolvedUniversity,
            academicLevel,
            fieldOfStudy,
            lastCgpa,
            interestedAmbassador,
            collaborationScore,
            hasLaptop: hasLaptopOption === 'yes' ? true : hasLaptopOption === 'no' ? false : null,
            writingExperience,
            availableStartDate,
            plannedDuration,
            flatmateOk: flatmateOption === 'yes' ? true : flatmateOption === 'no' ? false : null,
            personalAntiAiText,
            personalAntiAiPasted,
            boyStoryText,
            boyStoryPasted,
            aiFounderSearchText,
            videoMethod,
            videoUrl,
            schoolAgeProofUrl,
            confirmedPerks,
        }),
        [
            page,
            roleTrack,
            fullName,
            email,
            whatsappPhone,
            dateOfBirth,
            gender,
            resolvedUniversity,
            academicLevel,
            fieldOfStudy,
            lastCgpa,
            interestedAmbassador,
            collaborationScore,
            hasLaptopOption,
            writingExperience,
            availableStartDate,
            plannedDuration,
            flatmateOption,
            personalAntiAiText,
            personalAntiAiPasted,
            boyStoryText,
            boyStoryPasted,
            aiFounderSearchText,
            videoMethod,
            videoUrl,
            schoolAgeProofUrl,
            confirmedPerks,
        ]
    );

    const latestPayloadRef = useRef<SaveWriterDraftInput>({ currentPage: 1 });

    useEffect(() => {
        latestPayloadRef.current = currentDraftPayload;
    }, [currentDraftPayload]);

    const flushDraftSave = useCallback(async (override?: Partial<SaveWriterDraftInput>) => {
        if (!hydratedRef.current || submittedRef.current || withdrawnRef.current) return;
        if (override) {
            latestPayloadRef.current = { ...latestPayloadRef.current, ...override };
        }
        if (saveInFlightRef.current) {
            pendingSaveRef.current = true;
            return;
        }

        saveInFlightRef.current = true;
        try {
            do {
                pendingSaveRef.current = false;
                if (withdrawnRef.current) break;
                const payload = latestPayloadRef.current;
                const hasAnyValue =
                    Boolean(payload.roleTrack) ||
                    Boolean(payload.fullName?.trim()) ||
                    Boolean(payload.email?.trim()) ||
                    Boolean(payload.whatsappPhone?.trim()) ||
                    Boolean(payload.dateOfBirth) ||
                    Boolean(payload.gender) ||
                    Boolean(payload.university) ||
                    Boolean(payload.academicLevel) ||
                    Boolean(payload.fieldOfStudy?.trim()) ||
                    Boolean(payload.lastCgpa?.trim()) ||
                    Boolean(payload.interestedAmbassador) ||
                    payload.collaborationScore !== null ||
                    payload.hasLaptop !== null ||
                    Boolean(payload.writingExperience?.trim()) ||
                    Boolean(payload.availableStartDate) ||
                    Boolean(payload.plannedDuration) ||
                    payload.flatmateOk !== null ||
                    Boolean(payload.personalAntiAiText?.trim()) ||
                    Boolean(payload.boyStoryText?.trim()) ||
                    Boolean(payload.aiFounderSearchText?.trim()) ||
                    Boolean(payload.videoUrl?.trim()) ||
                    Boolean(payload.schoolAgeProofUrl?.trim()) ||
                    Object.values(payload.confirmedPerks || {}).some(Boolean);

                if (!hasAnyValue) break;

                setSaveState('saving');
                const res = await saveWriterApplicationDraft({
                    ...payload,
                    applicationId: draftIdRef.current || undefined,
                    draftToken: draftTokenRef.current || undefined,
                });

                if (res.alreadyWithdrawn) {
                    withdrawnRef.current = true;
                    setWithdrawnState((prev) => prev ?? { reason: null, futureBatchOk: null });
                    setSaveState('idle');
                    break;
                }

                if (res.alreadyCompleted) {
                    try {
                        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                    } catch {}
                    setDraftCreds(null, null);
                    setSaveState('idle');
                    break;
                }

                if (res.success && res.applicationId && res.draftToken) {
                    setDraftCreds(res.applicationId, res.draftToken);
                    try {
                        window.localStorage.setItem(
                            DRAFT_STORAGE_KEY,
                            JSON.stringify({
                                applicationId: res.applicationId,
                                draftToken: res.draftToken,
                            })
                        );
                    } catch {}
                    setSaveState('saved');
                }
            } while (pendingSaveRef.current && !submittedRef.current && !withdrawnRef.current);
        } catch {
            // Non-blocking auto-save fallback
        } finally {
            saveInFlightRef.current = false;
        }
    }, [setDraftCreds]);

    // Hydrate saved draft from resume link or localStorage on mount
    useEffect(() => {
        let cancelled = false;

        async function hydrateDraft() {
            try {
                let targetId = '';
                let targetToken = '';

                const params = new URLSearchParams(window.location.search);
                const resumeId = params.get('resume')?.trim() || '';
                const resumeToken = params.get('token')?.trim() || '';

                if (resumeId && resumeToken) {
                    targetId = resumeId;
                    targetToken = resumeToken;
                    try {
                        window.localStorage.setItem(
                            DRAFT_STORAGE_KEY,
                            JSON.stringify({ applicationId: targetId, draftToken: targetToken })
                        );
                    } catch {}
                    window.history.replaceState({}, '', window.location.pathname);
                } else {
                    const rawSaved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
                    if (rawSaved) {
                        const parsed = JSON.parse(rawSaved) as {
                            applicationId?: string;
                            draftToken?: string;
                        };
                        targetId = parsed.applicationId?.trim() || '';
                        targetToken = parsed.draftToken?.trim() || '';
                    }
                }

                if (!targetId || !targetToken) {
                    return;
                }

                const res = await getWriterApplicationDraft(targetId, targetToken);
                if (cancelled) return;

                if (!res.found) {
                    try {
                        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                    } catch {}
                    return;
                }

                if (res.isCompleted || !('draft' in res)) {
                    if ('fullName' in res) {
                        setSubmittedApplicationId(res.applicationId);
                        setFullName(res.fullName);
                        setWhatsappPhone(res.whatsappPhone);
                    }
                    try {
                        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                    } catch {}
                    return;
                }

                const d = res.draft;
                setDraftCreds(res.applicationId, targetToken);

                setRoleTrack(d.roleTrack);
                setFullName(d.fullName);
                setEmail(d.email);
                setWhatsappPhone(d.whatsappPhone);
                setDateOfBirth(d.dateOfBirth);
                setGender(d.gender);

                if (!d.university) {
                    setUniversityOption('');
                    setCustomUniversity('');
                } else if (['UNILAG', 'LASU', 'LASUSTECH'].includes(d.university)) {
                    setUniversityOption(d.university);
                    setCustomUniversity('');
                } else {
                    setUniversityOption('Other');
                    setCustomUniversity(d.university === 'Other' ? '' : d.university);
                }

                setAcademicLevel(d.academicLevel);
                setFieldOfStudy(d.fieldOfStudy);
                setLastCgpa(d.lastCgpa);
                setInterestedAmbassador(d.interestedAmbassador);
                setCollaborationScore(d.collaborationScore);
                setHasLaptopOption(d.hasLaptop === true ? 'yes' : d.hasLaptop === false ? 'no' : '');
                setWritingExperience(d.writingExperience || '');
                setPersonalAntiAiText(d.personalAntiAiText);
                setPersonalAntiAiPasted(d.personalAntiAiPasted);
                setAvailableStartDate(d.availableStartDate);
                setPlannedDuration(d.plannedDuration);
                setFlatmateOption(d.flatmateOk === true ? 'yes' : d.flatmateOk === false ? 'no' : '');
                setBoyStoryText(d.boyStoryText);
                setBoyStoryPasted(d.boyStoryPasted);
                setAiFounderSearchText(d.aiFounderSearchText);

                if (d.videoMethod === 'r2_upload') {
                    setVideoTab('upload');
                    if (d.videoUrl) {
                        setVideoFileName(d.videoUrl.split('/').pop() || 'Uploaded video');
                    }
                } else if (d.videoMethod === 'google_drive' || d.videoMethod === 'external_link') {
                    setVideoTab('link');
                } else {
                    setVideoTab('');
                }
                setVideoUrl(d.videoUrl);

                setSchoolAgeProofUrl(d.schoolAgeProofUrl);
                if (d.schoolAgeProofUrl) {
                    setProofFileName(d.schoolAgeProofUrl.split('/').pop() || 'Uploaded proof');
                }
                setConfirmedPerks(d.confirmedPerks);
                setPage(d.currentPage || 1);
                if (res.isWithdrawn) {
                    withdrawnRef.current = true;
                    setWithdrawnState({
                        reason: res.withdrawReason ?? null,
                        futureBatchOk: res.futureBatchOk ?? null,
                    });
                    setSaveState('idle');
                } else {
                    setResumedDraft(true);
                    setSaveState('saved');
                }
            } catch {
                // Non-blocking hydration fallback
            } finally {
                if (!cancelled) {
                    hydratedRef.current = true;
                }
            }
        }

        void hydrateDraft();

        return () => {
            cancelled = true;
        };
    }, [setDraftCreds]);

    // Debounced progressive auto-save whenever any form value or section page changes
    useEffect(() => {
        if (!hydratedRef.current || submittedApplicationId || withdrawnRef.current || withdrawnState) {
            return;
        }
        debounceTimerRef.current = window.setTimeout(() => {
            debounceTimerRef.current = null;
            void flushDraftSave();
        }, 4000);
        return () => {
            if (debounceTimerRef.current !== null) {
                window.clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
            }
        };
    }, [
        page,
        roleTrack,
        fullName,
        email,
        whatsappPhone,
        dateOfBirth,
        gender,
        universityOption,
        customUniversity,
        academicLevel,
        fieldOfStudy,
        lastCgpa,
        interestedAmbassador,
        collaborationScore,
        hasLaptopOption,
        writingExperience,
        personalAntiAiText,
        personalAntiAiPasted,
        availableStartDate,
        plannedDuration,
        flatmateOption,
        boyStoryText,
        boyStoryPasted,
        aiFounderSearchText,
        videoMethod,
        videoUrl,
        schoolAgeProofUrl,
        confirmedPerks,
        submittedApplicationId,
        withdrawnState,
        flushDraftSave,
    ]);

    // Flush any pending debounced draft save when switching tabs/apps on mobile
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden' && debounceTimerRef.current !== null) {
                window.clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
                if (!withdrawnRef.current) {
                    void flushDraftSave();
                }
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [flushDraftSave]);

    const personalWordCount = countWords(personalAntiAiText);
    const boyWordCount = countWords(boyStoryText);
    const allPerksChecked = Object.values(confirmedPerks).every(Boolean);
    const selectedAge = useMemo(() => computeExactAgeFromDob(dateOfBirth), [dateOfBirth]);
    const isAgeOutOfRange =
        selectedAge !== null && (selectedAge < WRITER_MIN_AGE || selectedAge > WRITER_MAX_AGE);

    const scrollToTop = () => {
        if (formTopRef.current) {
            const y = formTopRef.current.getBoundingClientRect().top + window.scrollY - 96;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    };

    const validatePage = (targetPage: number): string | null => {
        if (targetPage === 1) {
            if (!roleTrack) return 'Please select the role you are applying for.';
            if (fullName.trim().length < 2) return 'Please enter your full name.';
            if (!isValidEmail(email)) return 'Please enter a valid email address.';
            if (whatsappPhone.replace(/\D/g, '').length < 10) {
                return 'Please enter a valid WhatsApp phone number.';
            }
            if (!dateOfBirth) return 'Please select your date of birth.';
            if (selectedAge === null) return 'Please select a valid date of birth.';
            if (selectedAge < WRITER_MIN_AGE || selectedAge > WRITER_MAX_AGE) {
                return `Your date of birth shows age ${selectedAge}. This cohort is open strictly to writers aged ${WRITER_MIN_AGE} to ${WRITER_MAX_AGE}.`;
            }
            if (!gender) return 'Please select your gender.';
            if (!universityOption) return 'Please select the university you attend or graduated from.';
            if (universityOption === 'Other' && !customUniversity.trim()) {
                return 'Please type your university name.';
            }
            if (!academicLevel) return 'Please select your academic level or graduate status.';
            if (fieldOfStudy.trim().length < 2) return 'Please enter your course or field of study.';
            if (!lastCgpa.trim()) return 'Please enter your last GPA or CGPA (e.g. 4.15 / 5.0).';
        }
        if (targetPage === 2) {
            if (collaborationScore === null) {
                return 'Please rate how well you work with people (1 to 10).';
            }
            if (!hasLaptopOption) return 'Please let us know whether you have a working laptop.';
            if (personalWordCount < 50) {
                return personalWordCount === 0
                    ? 'Please answer the personal prompt (minimum 50 words).'
                    : `Please write at least 50 words for your personal answer (currently ${personalWordCount}).`;
            }
        }
        if (targetPage === 3) {
            if (!availableStartDate) return 'Please pick your earliest available start date.';
            if (!plannedDuration) return 'Please choose how long you plan to work with us.';
            if (!flatmateOption) return 'Please indicate whether you can live with a flatmate.';
            if (boyWordCount < 15) return 'Please write at least 15 words for the story prompt.';
            if (countWords(aiFounderSearchText) < 5) {
                return 'Please paste your ~20-word AI check summary of who founded the company.';
            }
            if (videoUploading) return 'Please wait for your video upload to finish.';
            if (!videoUrl.trim() || !isValidHttpUrl(videoUrl)) {
                return videoTab === 'link'
                    ? 'Please paste a valid Google Drive or YouTube Unlisted video link.'
                    : 'Please record or upload your 60-second video, or paste a Google Drive / YouTube link.';
            }
            if (proofUploading) return 'Please wait for your proof document upload to finish.';
            if (!schoolAgeProofUrl.trim() || !isValidHttpUrl(schoolAgeProofUrl)) {
                return 'Please upload your Proof of School & Age document (PDF or image, max 10 MB).';
            }
        }
        return null;
    };

    const handleNext = () => {
        const err = validatePage(page);
        if (err) {
            setPageError(err);
            return;
        }
        const nextPage = Math.min(4, page + 1);
        setPageError(null);
        setSlideDirection('forward');
        setHasNavigated(true);
        setPage(nextPage);
        void flushDraftSave({ currentPage: nextPage });
        scrollToTop();
    };

    const handleBack = () => {
        const prevPage = Math.max(1, page - 1);
        setPageError(null);
        setSlideDirection('backward');
        setHasNavigated(true);
        setPage(prevPage);
        void flushDraftSave({ currentPage: prevPage });
        scrollToTop();
    };

    const handleClearForm = () => {
        if (page > 1) {
            setSlideDirection('backward');
            setHasNavigated(true);
        } else {
            setHasNavigated(false);
        }
        setPage(1);
        setRoleTrack('');
        setFullName('');
        setEmail('');
        setWhatsappPhone('');
        setDateOfBirth('');
        setGender('');
        setUniversityOption('');
        setCustomUniversity('');
        setAcademicLevel('');
        setFieldOfStudy('');
        setLastCgpa('');
        setInterestedAmbassador(false);
        setCollaborationScore(null);
        setHasLaptopOption('');
        setWritingExperience('');
        setPersonalAntiAiText('');
        setPersonalAntiAiPasted(false);
        setAvailableStartDate('');
        setPlannedDuration('');
        setFlatmateOption('');
        setBoyStoryText('');
        setBoyStoryPasted(false);
        setAiFounderSearchText('');
        setVideoTab('');
        setVideoUrl('');
        setVideoFileName('');
        setVideoError(null);
        setSchoolAgeProofUrl('');
        setProofFileName('');
        setProofError(null);
        setReferrals([]);
        setConfirmedPerks({
            weeklyPayFriday: false,
            onsiteIkoroduWeekendsFree: false,
            sharedFlatSolarStarlink: false,
            selfCateredKitchen: false,
            bookSprintToRetainedAndAmbassador: false,
        });
        setPageError(null);
        setSubmitError(null);
        setResumedDraft(false);
        setSaveState('idle');
        withdrawnRef.current = false;
        setWithdrawnState(null);
        setOptOutDialogOpen(false);
        setOptOutInitialReason(undefined);
        setReopenError(null);
        setDraftCreds(null, null);
        try {
            window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {}
        scrollToTop();
    };

    const handleVideoUpload = async (file: File | undefined): Promise<boolean> => {
        if (!file) return false;
        setVideoError(null);
        const baseType = (file.type || '').split(';')[0].trim().toLowerCase() || 'video/mp4';
        const allowed = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'];
        if (!allowed.includes(baseType) && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) {
            setVideoError('Unsupported format. Use MP4, MOV, WEBM, or M4V — or switch to Google Drive link.');
            return false;
        }
        if (file.size > 50 * 1024 * 1024) {
            setVideoError('Video exceeds 50 MB. Please switch to the Google Drive / YouTube link option.');
            return false;
        }
        setVideoUploading(true);
        setVideoProgress(8);
        try {
            const contentType = allowed.includes(baseType) ? baseType : 'video/mp4';
            const res = await fetch('/api/writers/upload-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: file.name, contentType, fileSize: file.size, kind: 'video' }),
            });
            const data = await res.json();
            if (!res.ok || !data.uploadUrl) {
                throw new Error(data.error || 'Could not start video upload.');
            }
            let uploadedUrl = '';
            if (data.provider === 'cloudinary') {
                uploadedUrl = await uploadToCloudinaryWithProgress(
                    data.uploadUrl,
                    file,
                    {
                        apiKey: data.apiKey,
                        timestamp: data.timestamp,
                        signature: data.signature,
                        folder: data.folder,
                    },
                    setVideoProgress
                );
            } else {
                if (!data.publicUrl) {
                    throw new Error('Could not start video upload.');
                }
                await uploadWithProgress(data.uploadUrl, file, contentType, setVideoProgress);
                uploadedUrl = data.publicUrl;
            }
            setVideoUrl(uploadedUrl);
            setVideoFileName(file.name);
            setPageError(null);
            void flushDraftSave({ videoUrl: uploadedUrl, videoMethod: 'r2_upload' });
            return true;
        } catch (err: any) {
            setVideoError(`${err?.message || 'Upload failed.'} Choose Google Drive / YouTube link above instead.`);
            return false;
        } finally {
            setVideoUploading(false);
        }
    };

    const handleProofUpload = async (file: File | undefined) => {
        if (!file) return;
        setProofError(null);
        const baseType = (file.type || '').split(';')[0].trim().toLowerCase();
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
        if (!allowed.includes(baseType) && !/\.(jpe?g|png|webp|pdf)$/i.test(file.name)) {
            setProofError('Please upload a PDF, JPG, PNG, or WEBP file.');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setProofError('File exceeds 10 MB.');
            return;
        }
        setProofUploading(true);
        setProofProgress(10);
        try {
            const contentType = baseType || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
            const res = await fetch('/api/writers/upload-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: file.name, contentType, fileSize: file.size, kind: 'proof_doc' }),
            });
            const data = await res.json();
            if (!res.ok || !data.uploadUrl) {
                throw new Error(data.error || 'Direct upload unavailable');
            }
            let uploadedUrl = '';
            if (data.provider === 'cloudinary') {
                uploadedUrl = await uploadToCloudinaryWithProgress(
                    data.uploadUrl,
                    file,
                    {
                        apiKey: data.apiKey,
                        timestamp: data.timestamp,
                        signature: data.signature,
                        folder: data.folder,
                    },
                    setProofProgress
                );
            } else {
                if (!data.publicUrl) {
                    throw new Error('Direct upload unavailable');
                }
                await uploadWithProgress(data.uploadUrl, file, contentType, setProofProgress);
                uploadedUrl = data.publicUrl;
            }
            setSchoolAgeProofUrl(uploadedUrl);
            setProofFileName(file.name);
            setPageError(null);
            void flushDraftSave({ schoolAgeProofUrl: uploadedUrl });
        } catch (primaryErr: any) {
            if (file.size < 4 * 1024 * 1024) {
                try {
                    setProofProgress(50);
                    const fd = new FormData();
                    fd.append('file', file);
                    fd.append('folder', 'writers_proofs');
                    const fbRes = await fetch('/api/upload', { method: 'POST', body: fd });
                    const fbData = await fbRes.json();
                    if (!fbRes.ok || !fbData.secure_url) throw new Error(fbData.error || 'Upload failed');
                    setProofProgress(100);
                    setSchoolAgeProofUrl(fbData.secure_url);
                    setProofFileName(file.name);
                    setPageError(null);
                    void flushDraftSave({ schoolAgeProofUrl: fbData.secure_url });
                } catch (fbErr: any) {
                    setProofError(fbErr?.message || primaryErr?.message || 'Upload failed.');
                }
            } else {
                setProofError(primaryErr?.message || 'Upload failed. Please try a file under 4 MB.');
            }
        } finally {
            setProofUploading(false);
        }
    };

    const addReferralRow = () => {
        if (referrals.length >= 3) return;
        setReferrals((prev) => [
            ...prev,
            {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                friendName: '',
                friendWhatsapp: '',
                friendEmail: '',
                inviteStatus: 'recorded',
                sending: false,
                error: null,
                note: null,
            },
        ]);
    };

    const updateReferralRow = (id: string, patch: Partial<ReferralDraftRow>) => {
        setReferrals((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    };

    const removeReferralRow = (id: string) => {
        setReferrals((prev) => prev.filter((r) => r.id !== id));
    };

    const handleSendReferralInvite = async (row: ReferralDraftRow) => {
        if (!row.friendName.trim()) {
            updateReferralRow(row.id, { error: "Enter friend's name first." });
            return;
        }
        if (!isValidEmail(row.friendEmail)) {
            updateReferralRow(row.id, { error: 'Enter a valid friend email.' });
            return;
        }
        updateReferralRow(row.id, { sending: true, error: null, note: null });
        try {
            const res = await sendWriterReferralInvite({
                referrerName: fullName.trim() || 'A fellow writer',
                referrerEmail: email.trim() || undefined,
                friendName: row.friendName.trim(),
                friendEmail: row.friendEmail.trim(),
                friendWhatsapp: row.friendWhatsapp.trim() || undefined,
                applicationId: draftIdRef.current || undefined,
            });
            if (!res.success) {
                updateReferralRow(row.id, { sending: false, error: res.error || 'Could not send invite.' });
                return;
            }
            updateReferralRow(row.id, {
                sending: false,
                inviteStatus: 'email_sent',
                error: null,
                note: res.alreadySent ? 'Already invited recently' : 'Invite email sent',
            });
        } catch (err: any) {
            updateReferralRow(row.id, { sending: false, error: err?.message || 'Invite failed.' });
        }
    };

    const handleSubmit = async () => {
        if (!allPerksChecked) {
            setSubmitError('Please check all 5 residency terms before submitting.');
            return;
        }
        if (selectedAge === null || isAgeOutOfRange) {
            setSubmitError(
                selectedAge !== null
                    ? `Your date of birth shows age ${selectedAge}. This cohort is open strictly to writers aged ${WRITER_MIN_AGE} to ${WRITER_MAX_AGE}.`
                    : 'Please select a valid date of birth on Page 1 before submitting.'
            );
            return;
        }
        if (
            !roleTrack ||
            collaborationScore === null ||
            !hasLaptopOption ||
            !plannedDuration ||
            !flatmateOption ||
            !videoMethod
        ) {
            setSubmitError('Please complete all previous sections before submitting.');
            return;
        }

        setSubmitError(null);
        setSubmitting(true);

        const cleanedReferrals: WriterReferralInput[] = referrals
            .filter((r) => r.friendName.trim() || r.friendEmail.trim() || r.friendWhatsapp.trim())
            .map((r) => ({
                friendName: r.friendName.trim() || 'Writer Friend',
                friendWhatsapp: r.friendWhatsapp.trim() || undefined,
                friendEmail: r.friendEmail.trim() || undefined,
                inviteStatus: r.inviteStatus,
            }));

        try {
            const res = await submitWriterApplication({
                applicationId: draftIdRef.current || undefined,
                draftToken: draftTokenRef.current || undefined,
                roleTrack,
                fullName: fullName.trim(),
                email: email.trim(),
                whatsappPhone: whatsappPhone.trim(),
                dateOfBirth,
                gender,
                university: resolvedUniversity,
                academicLevel,
                fieldOfStudy: fieldOfStudy.trim(),
                lastCgpa: lastCgpa.trim() || undefined,
                interestedAmbassador,
                collaborationScore,
                hasLaptop: hasLaptopOption === 'yes',
                writingExperience: writingExperience.trim(),
                availableStartDate,
                plannedDuration,
                flatmateOk: flatmateOption === 'yes',
                personalAntiAiText: personalAntiAiText.trim(),
                personalAntiAiPasted,
                boyStoryText: boyStoryText.trim(),
                boyStoryPasted,
                aiFounderSearchText: aiFounderSearchText.trim(),
                videoMethod,
                videoUrl: videoUrl.trim(),
                schoolAgeProofUrl: schoolAgeProofUrl.trim(),
                confirmedPerks,
                referrals: cleanedReferrals.length > 0 ? cleanedReferrals : undefined,
            });

            if (!res.success || !res.applicationId) {
                setSubmitError(res.error || 'Submission failed. Please review your responses.');
                setSubmitting(false);
                return;
            }
            setSubmittedApplicationId(res.applicationId);
            setSubmitting(false);
            setDraftCreds(null, null);
            try {
                window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                if (res.draftToken) {
                    window.localStorage.setItem(
                        SUBMITTED_TOKEN_KEY,
                        JSON.stringify({
                            applicationId: res.applicationId,
                            draftToken: res.draftToken,
                        })
                    );
                }
            } catch {}
            scrollToTop();
        } catch (err: any) {
            setSubmitError(err?.message || 'Network error. Please try again.');
            setSubmitting(false);
        }
    };

    const sectionTitles = [
        'Personal & Campus Details',
        'Team Fit & Voice',
        'Availability, Audition & Verification',
        'Residency Terms Confirmation',
    ];

    const firstName = fullName.trim().split(/\s+/)[0] || undefined;
    const showFloatingOptOut =
        !submittedApplicationId &&
        !withdrawnState &&
        Boolean(draftCredentials?.applicationId) &&
        (email.includes('@') || whatsappPhone.replace(/\D/g, '').length >= 7) &&
        !isMobileInputFocused;

    const handleReopenDraft = async () => {
        if (!draftCredentials?.applicationId || !draftCredentials?.draftToken) return;
        setReopenError(null);
        setReopening(true);
        try {
            const res = await reopenWriterApplicationDraft(
                draftCredentials.applicationId,
                draftCredentials.draftToken
            );
            if (!res.success) {
                setReopenError(res.error || 'Could not reopen your draft right now.');
                setReopening(false);
                return;
            }
            withdrawnRef.current = false;
            setWithdrawnState(null);
            setResumedDraft(true);
            setSaveState('saved');
            setReopening(false);
            scrollToTop();
        } catch (err: any) {
            setReopenError(err?.message || 'Could not reopen your draft.');
            setReopening(false);
        }
    };

    const parsedWithdrawn = withdrawnState ? parseWithdrawReason(withdrawnState.reason) : null;
    const matchedWithdrawnOption = parsedWithdrawn
        ? WRITER_WITHDRAW_REASON_OPTIONS.find((opt) => opt.code === parsedWithdrawn.code)
        : undefined;
    const withdrawnReasonLabel =
        parsedWithdrawn?.label || matchedWithdrawnOption?.label || '';

    return (
        <Box
            sx={{
                minHeight: '100vh',
                bgcolor: '#F3F6F3',
                pt: { xs: 19, sm: 17, md: 17.5 },
                pb: { xs: 10, md: 14 },
                fontFamily: plusJakartaSans.style.fontFamily,
            }}
        >
            <Container maxWidth="sm" sx={{ maxWidth: '640px !important', px: { xs: 2, sm: 3 } }}>
                <Box ref={formTopRef} />

                {/* Open Editorial Hero Section */}
                <Box sx={{ mb: 4 }}>
                    {/* Plain-Text Live Activity Line (No Pill) */}
                    <Box
                        sx={{
                            display: 'inline-flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 1,
                            mb: 1.5,
                        }}
                    >
                        <Box
                            sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: '#16A34A',
                                animation: `${livePulse} 2.2s infinite`,
                                flexShrink: 0,
                            }}
                        />
                        {liveStatus?.lastReviewerName && liveStatus?.lastReviewedAt ? (
                            <Typography sx={{ fontSize: '0.84rem', color: MUTED, fontWeight: 500 }}>
                                <strong style={{ color: INK }}>{liveStatus.lastReviewerName}</strong> checked applications{' '}
                                {formatReviewedAgo(liveStatus.lastReviewedAt)}
                                {(liveStatus.shortlistedCount ?? 0) > 0
                                    ? ` · ${liveStatus.shortlistedCount} shortlisted`
                                    : ''}
                            </Typography>
                        ) : (
                            <Typography sx={{ fontSize: '0.84rem', color: INK, fontWeight: 600 }}>
                                Batch 3 · Applications open
                                {(liveStatus?.shortlistedCount ?? 0) > 0
                                    ? ` · ${liveStatus.shortlistedCount} shortlisted`
                                    : ''}
                            </Typography>
                        )}
                    </Box>

                    <Typography
                        variant="h1"
                        sx={{
                            fontFamily: plusJakartaSans.style.fontFamily,
                            fontWeight: 800,
                            fontSize: { xs: '2rem', sm: '2.55rem' },
                            letterSpacing: '-0.03em',
                            lineHeight: 1.12,
                            color: INK,
                            mb: 1.1,
                        }}
                    >
                        Join our Writers Team
                    </Typography>

                    <Typography sx={{ fontSize: '0.98rem', color: MUTED, lineHeight: 1.6, mb: 2 }}>
                        Work on-site in Ikorodu for 5 flexible days a week (weekends included, 2 days off) to research, write, and sharpen drafts for an upcoming book — starting from as little as one week on a rolling basis. Paid weekly (₦25,000/week), with top writers retained for regular FoodNerve articles.
                    </Typography>

                    {/* Visible Phone Contact (Official WhatsApp Logo) + Next Virtual Meeting Date */}
                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: { xs: 1.5, sm: 2.75 },
                            mb: 2,
                        }}
                    >
                        <Typography
                            component="a"
                            href={WHATSAPP_HELP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                                fontSize: '0.92rem',
                                fontWeight: 600,
                                color: INK,
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.9,
                                '&:hover': { color: BRAND, textDecoration: 'underline' },
                            }}
                        >
                            <WhatsAppLogo size={19} />
                            <span>+234 905 073 7183</span>
                        </Typography>

                        <Box
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.75,
                                color: MUTED,
                                fontSize: '0.86rem',
                                fontWeight: 500,
                            }}
                        >
                            <Calendar size={15} color={BRAND} />
                            <span>Next virtual meeting: {getNextVirtualMeetingLabel()}</span>
                        </Box>
                    </Box>

                    {/* Collapsible Perks Drawer */}
                    <Box sx={{ mb: 3 }}>
                        <Box
                            component="button"
                            type="button"
                            onClick={() => setPerksOpen((v) => !v)}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.75,
                                py: 0.5,
                                px: 0,
                                border: 'none',
                                bgcolor: 'transparent',
                                color: INK,
                                fontFamily: plusJakartaSans.style.fontFamily,
                                fontSize: '0.86rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                '&:hover': { color: BRAND },
                            }}
                        >
                            <span>View residency perks &amp; terms</span>
                            {perksOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </Box>

                        <Collapse in={perksOpen}>
                            <Box
                                sx={{
                                    mt: 1.25,
                                    p: 2.25,
                                    borderRadius: '14px',
                                    bgcolor: 'rgba(255, 255, 255, 0.85)',
                                    border: `1px solid ${BORDER}`,
                                    display: 'grid',
                                    gap: 1.1,
                                }}
                            >
                                <Box
                                    component="img"
                                    src="/images/writers-workspace.png"
                                    alt="FoodNerve collaborative workspace"
                                    sx={{
                                        width: '100%',
                                        height: { xs: 150, sm: 190 },
                                        objectFit: 'cover',
                                        objectPosition: 'center 42%',
                                        borderRadius: '10px',
                                        mb: 0.5,
                                        display: 'block',
                                    }}
                                />
                                {PERK_ITEMS.map((item) => (
                                    <Box key={item.key} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                        <Box
                                            sx={{
                                                mt: 0.75,
                                                width: 5,
                                                height: 5,
                                                borderRadius: '50%',
                                                bgcolor: BRAND,
                                                flexShrink: 0,
                                            }}
                                        />
                                        <Typography sx={{ fontSize: '0.85rem', color: INK, lineHeight: 1.45 }}>
                                            <strong>{item.title}</strong> — <span style={{ color: MUTED }}>{item.detail}</span>
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        </Collapse>
                    </Box>

                    {/* Broken-Line Progress Indicator (4 Discrete Segments) + Auto-Save Status */}
                    <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, color: BRAND }}>
                                Page {page} of 4 — {sectionTitles[page - 1]}
                            </Typography>
                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, flexShrink: 0 }}>
                                {!submittedApplicationId && !withdrawnState && (saveState !== 'idle' || resumedDraft) && (
                                    <Typography sx={{ fontSize: '0.75rem', color: MUTED, fontWeight: 500 }}>
                                        {saveState === 'saving'
                                            ? 'Saving progress…'
                                            : resumedDraft && saveState !== 'saved'
                                              ? 'Resumed saved draft'
                                              : 'Progress saved'}
                                    </Typography>
                                )}
                                <Typography sx={{ fontSize: '0.8rem', color: MUTED }}>
                                    {page} / 4
                                </Typography>
                            </Box>
                        </Box>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                            {[1, 2, 3, 4].map((seg) => (
                                <Box
                                    key={seg}
                                    sx={{
                                        height: 4,
                                        borderRadius: 99,
                                        bgcolor: seg <= page ? BRAND : 'rgba(27, 94, 32, 0.16)',
                                        transition: 'background-color 0.25s ease',
                                    }}
                                />
                            ))}
                        </Box>
                    </Box>
                </Box>

                {submittedApplicationId ? (
                    <Box
                        sx={{
                            bgcolor: '#FFFFFF',
                            border: `1.5px solid ${BORDER}`,
                            borderRadius: '18px',
                            p: { xs: 3, sm: 4.5 },
                            boxShadow: '0 2px 14px rgba(17, 24, 39, 0.04)',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: BRAND, mb: 1.5 }}>
                            <CheckCircle2 size={24} />
                            <Typography sx={{ fontSize: '1.25rem', fontWeight: 700, color: INK }}>
                                Your response has been recorded.
                            </Typography>
                        </Box>
                        <Typography sx={{ fontSize: '0.93rem', color: MUTED, lineHeight: 1.6, mb: 2.5 }}>
                            Thank you, {fullName ? fullName.split(' ')[0] : 'Writer'}. Shortlisted applicants are contacted directly on WhatsApp{whatsappPhone ? ` (${whatsappPhone})` : ''}.
                        </Typography>
                        <Typography sx={{ fontSize: '0.84rem', color: MUTED, mb: 3 }}>
                            Reference ID: <strong style={{ color: INK }}>{submittedApplicationId}</strong>
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                            <PremiumButton
                                baseColor={BRAND}
                                onClick={() => window.open(WHATSAPP_HELP_URL, '_blank', 'noopener,noreferrer')}
                            >
                                Chat on WhatsApp
                            </PremiumButton>
                            <Link href="/careers" style={{ textDecoration: 'none' }}>
                                <PremiumButton variant="outlined" baseColor={BRAND}>
                                    Back to Careers
                                </PremiumButton>
                            </Link>
                        </Box>
                    </Box>
                ) : withdrawnState ? (
                    <Box
                        sx={{
                            bgcolor: '#FFFFFF',
                            border: `1.5px solid ${BORDER}`,
                            borderRadius: '18px',
                            p: { xs: 3, sm: 4.5 },
                            boxShadow: '0 2px 14px rgba(17, 24, 39, 0.04)',
                            display: 'grid',
                            gap: 1.75,
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: BRAND }}>
                            <CheckCircle2 size={24} />
                            <Typography sx={{ fontSize: '1.2rem', fontWeight: 800, color: INK }}>
                                Your draft is closed
                            </Typography>
                        </Box>
                        <Typography sx={{ fontSize: '0.93rem', color: MUTED, lineHeight: 1.6 }}>
                            We stopped follow-up messages for this form{firstName ? `, ${firstName}` : ''}.
                        </Typography>
                        {(withdrawnReasonLabel || withdrawnState.futureBatchOk) && (
                            <Box
                                sx={{
                                    p: 2,
                                    borderRadius: '14px',
                                    bgcolor: '#F9FAFB',
                                    border: `1px solid ${BORDER}`,
                                    display: 'grid',
                                    gap: 0.5,
                                }}
                            >
                                {withdrawnReasonLabel && (
                                    <Typography sx={{ fontSize: '0.88rem', color: INK, fontWeight: 600 }}>
                                        Reason: {withdrawnReasonLabel}
                                    </Typography>
                                )}
                                {parsedWithdrawn?.note && (
                                    <Typography sx={{ fontSize: '0.84rem', color: MUTED }}>
                                        Note: {parsedWithdrawn.note}
                                    </Typography>
                                )}
                                {withdrawnState.futureBatchOk && (
                                    <Typography sx={{ fontSize: '0.84rem', color: BRAND, fontWeight: 600 }}>
                                        We noted that we can still check back with you for a future batch.
                                    </Typography>
                                )}
                            </Box>
                        )}
                        {reopenError && (
                            <Alert severity="error" sx={{ borderRadius: '12px' }}>
                                {reopenError}
                            </Alert>
                        )}
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, pt: 0.5 }}>
                            <PremiumButton
                                type="button"
                                baseColor={BRAND}
                                disabled={reopening || !draftCredentials}
                                startIcon={
                                    reopening ? <CircularProgress size={16} color="inherit" /> : undefined
                                }
                                onClick={handleReopenDraft}
                            >
                                {reopening ? 'Reopening…' : 'Reopen my draft & continue'}
                            </PremiumButton>
                        </Box>
                    </Box>
                ) : (
                    <Box sx={{ display: 'grid', gap: 2, pb: showFloatingOptOut ? 11 : 0 }}>
                        {/* Sliding Viewport Wrapper */}
                        <Box sx={{ overflow: 'hidden', mx: -0.5, px: 0.5, py: 0.5 }}>
                            <Box
                                key={page}
                                sx={{
                                    display: 'grid',
                                    gap: 2,
                                    ...(hasNavigated
                                        ? {
                                              animation: `${
                                                  slideDirection === 'forward'
                                                      ? slideInFromRight
                                                      : slideInFromLeft
                                              } 380ms cubic-bezier(0.22, 1, 0.36, 1) both`,
                                              '@media (prefers-reduced-motion: reduce)': {
                                                  animation: 'none',
                                              },
                                          }
                                        : {}),
                                }}
                            >
                                {/* PAGE 1: Single-column Google Forms stack (all fields visible upfront) */}
                                {page === 1 && (
                                    <>
                                        <QuestionCard
                                            title="Which role are you applying for?"
                                            filled={Boolean(roleTrack)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={520}
                                                colorTheme={BRAND}
                                                label="Choose track..."
                                                options={TRACK_OPTIONS}
                                                value={TRACK_OPTIONS.find((o) => o.id === roleTrack) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<WriterRoleTrack>) => {
                                                    setRoleTrack(opt.id as WriterRoleTrack);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Full Name"
                                            filled={fullName.trim().length >= 2}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                colorTheme={BRAND}
                                                label="Your full name"
                                                value={fullName}
                                                onChange={(e) => {
                                                    setFullName(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Email"
                                            filled={isValidEmail(email)}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                type="email"
                                                colorTheme={BRAND}
                                                label="Your email address"
                                                value={email}
                                                onChange={(e) => {
                                                    setEmail(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="WhatsApp Phone Number"
                                            filled={whatsappPhone.replace(/\D/g, '').length >= 10}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                type="tel"
                                                colorTheme={BRAND}
                                                label="e.g. 0803 123 4567"
                                                value={whatsappPhone}
                                                onChange={(e) => {
                                                    setWhatsappPhone(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Date of Birth"
                                            filled={selectedAge !== null && !isAgeOutOfRange}
                                        >
                                            <PremiumDatePicker
                                                fullWidth
                                                colorTheme={BRAND}
                                                label="Select date of birth"
                                                value={dateOfBirth}
                                                onChange={(e) => {
                                                    setDateOfBirth(e.target.value);
                                                    setPageError(null);
                                                }}
                                                maxDate={new Date()}
                                                defaultViewYear={2004}
                                            />
                                            <Typography sx={{ fontSize: '0.8rem', color: MUTED, mt: 1, lineHeight: 1.45 }}>
                                                This cohort is open strictly to writers aged {WRITER_MIN_AGE} to {WRITER_MAX_AGE}.
                                            </Typography>
                                            {isAgeOutOfRange && (
                                                <Alert
                                                    severity="warning"
                                                    sx={{
                                                        mt: 1.5,
                                                        borderRadius: '12px',
                                                        border: '1.5px solid rgba(180, 83, 9, 0.28)',
                                                        bgcolor: 'rgba(180, 83, 9, 0.06)',
                                                        color: '#78350F',
                                                        fontSize: '0.86rem',
                                                        lineHeight: 1.5,
                                                        '& .MuiAlert-icon': { color: AMBER },
                                                    }}
                                                >
                                                    Your date of birth shows you are {selectedAge} years old. This cohort is only for writers aged {WRITER_MIN_AGE} to {WRITER_MAX_AGE}. Please do not spend time filling out the rest of this form.
                                                </Alert>
                                            )}
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Gender"
                                            filled={Boolean(gender)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={460}
                                                colorTheme={BRAND}
                                                label="Select gender..."
                                                options={GENDER_OPTIONS}
                                                value={GENDER_OPTIONS.find((o) => o.id === gender) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<string>) => {
                                                    setGender(String(opt.id));
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="University (Current or Graduated From)"
                                            filled={
                                                Boolean(universityOption) &&
                                                (universityOption !== 'Other' || customUniversity.trim().length > 0)
                                            }
                                        >
                                            <Box sx={{ display: 'grid', gap: 1.5 }}>
                                                <PremiumDropdown
                                                    fullWidth
                                                    popoverWidth={520}
                                                    colorTheme={BRAND}
                                                    label="Choose university..."
                                                    options={UNIVERSITY_OPTIONS}
                                                    value={UNIVERSITY_OPTIONS.find((o) => o.id === universityOption) || null}
                                                    renderOption={renderCleanDropdownOption}
                                                    onChange={(opt: PremiumDropdownOption<string>) => {
                                                        setUniversityOption(String(opt.id));
                                                        setPageError(null);
                                                    }}
                                                />
                                                {universityOption === 'Other' && (
                                                    <PremiumTextField
                                                        fullWidth
                                                        colorTheme={BRAND}
                                                        label="Type your university name"
                                                        value={customUniversity}
                                                        onChange={(e) => {
                                                            setCustomUniversity(e.target.value);
                                                            setPageError(null);
                                                        }}
                                                    />
                                                )}
                                            </Box>
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Current Level / Graduate Status"
                                            filled={Boolean(academicLevel)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={460}
                                                colorTheme={BRAND}
                                                label="Choose level..."
                                                options={LEVEL_OPTIONS}
                                                value={LEVEL_OPTIONS.find((o) => o.id === academicLevel) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<string>) => {
                                                    setAcademicLevel(String(opt.id));
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Field of Study / Course"
                                            filled={fieldOfStudy.trim().length >= 2}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                colorTheme={BRAND}
                                                label="e.g. Mass Communication, Biochemistry"
                                                value={fieldOfStudy}
                                                onChange={(e) => {
                                                    setFieldOfStudy(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Last GPA or CGPA"
                                            filled={lastCgpa.trim().length > 0}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                colorTheme={BRAND}
                                                label="e.g. 4.15 / 5.0"
                                                value={lastCgpa}
                                                onChange={(e) => {
                                                    setLastCgpa(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="FoodNerve Society Campus Ambassador"
                                            required={false}
                                            filled={interestedAmbassador}
                                            helper="Students who work well with us can also represent FoodNerve Society on campus."
                                        >
                                            <PremiumSwitch
                                                colorTheme={BRAND}
                                                checked={interestedAmbassador}
                                                onChange={(e) => setInterestedAmbassador(e.target.checked)}
                                                label="Yes, I am interested in becoming a Campus Ambassador"
                                            />
                                        </QuestionCard>
                                    </>
                                )}

                                {/* PAGE 2 */}
                                {page === 2 && (
                                    <>
                                        <QuestionCard
                                            title="How well do you work with people?"
                                            helper="1 = Shy, 10 = Confident"
                                            filled={collaborationScore !== null && collaborationScore >= 1 && collaborationScore <= 10}
                                        >
                                            <Box
                                                sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: { xs: 'repeat(5, 1fr)', sm: 'repeat(10, 1fr)' },
                                                    gap: 1,
                                                }}
                                            >
                                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                                                    const active = collaborationScore === num;
                                                    return (
                                                        <Box
                                                            key={num}
                                                            component="button"
                                                            type="button"
                                                            onClick={() => {
                                                                setCollaborationScore(num);
                                                                setPageError(null);
                                                            }}
                                                            sx={{
                                                                minHeight: 44,
                                                                borderRadius: '10px',
                                                                border: active
                                                                    ? `1.5px solid ${BRAND}`
                                                                    : `1px solid ${BORDER}`,
                                                                bgcolor: active ? BRAND : '#FAFBFA',
                                                                color: active ? '#FFFFFF' : INK,
                                                                fontWeight: 600,
                                                                fontSize: '0.9rem',
                                                                cursor: 'pointer',
                                                            }}
                                                        >
                                                            {num}
                                                        </Box>
                                                    );
                                                })}
                                            </Box>
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Do you have a working laptop?"
                                            filled={Boolean(hasLaptopOption)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={460}
                                                colorTheme={BRAND}
                                                label="Select..."
                                                options={YES_NO_OPTIONS}
                                                value={YES_NO_OPTIONS.find((o) => o.id === hasLaptopOption) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<'yes' | 'no'>) => {
                                                    setHasLaptopOption(opt.id as 'yes' | 'no');
                                                    setPageError(null);
                                                }}
                                            />
                                            <Typography sx={{ fontSize: '0.8rem', color: MUTED, mt: 1, lineHeight: 1.45 }}>
                                                Having a working laptop is not a requirement.
                                            </Typography>
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Writing or Research Experience"
                                            required={false}
                                            helper="Optional — share any articles, campus publications, blogs, research work, or links to pieces you've written. No formal experience required; clear writers without published clips are welcome."
                                            filled={writingExperience.trim().length > 0}
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                multiline
                                                minRows={3}
                                                colorTheme={BRAND}
                                                label="Your writing experience or links (optional)"
                                                value={writingExperience}
                                                onChange={(e) => setWritingExperience(e.target.value)}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Tell us something true about your personal life that AI could never know about you."
                                            helper="Minimum 50 words. Write naturally as yourself."
                                            filled={personalWordCount >= 50}
                                            rightMeta={
                                                <Typography
                                                    sx={{
                                                        fontSize: '0.82rem',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                        color:
                                                            personalWordCount >= 50
                                                                ? BRAND
                                                                : personalWordCount > 0
                                                                  ? AMBER
                                                                  : MUTED,
                                                    }}
                                                >
                                                    {personalWordCount >= 50
                                                        ? `${personalWordCount} words ✓`
                                                        : `${personalWordCount} / 50 words min`}
                                                </Typography>
                                            }
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                multiline
                                                minRows={4}
                                                colorTheme={BRAND}
                                                label="Your answer (50 words minimum)"
                                                value={personalAntiAiText}
                                                onChange={(e) => {
                                                    setPersonalAntiAiText(e.target.value);
                                                    setPageError(null);
                                                }}
                                                slotProps={{
                                                    htmlInput: {
                                                        onPaste: () => setPersonalAntiAiPasted(true),
                                                    },
                                                }}
                                            />
                                        </QuestionCard>
                                    </>
                                )}

                                {/* PAGE 3 */}
                                {page === 3 && (
                                    <>
                                        <QuestionCard
                                            title="When are you available to start?"
                                            helper="We onboard on a rolling basis."
                                            filled={Boolean(availableStartDate)}
                                        >
                                            <PremiumDatePicker
                                                fullWidth
                                                colorTheme={BRAND}
                                                label="Select start date"
                                                value={availableStartDate}
                                                onChange={(e) => {
                                                    setAvailableStartDate(e.target.value);
                                                    setPageError(null);
                                                }}
                                                minDate={new Date()}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="How long do you plan to work with us?"
                                            helper="5 work days/week + 2 days off. Weekends count (e.g., Sat & Sun + 3 weekdays around lectures)."
                                            filled={Boolean(plannedDuration)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={520}
                                                colorTheme={BRAND}
                                                label="Choose duration..."
                                                options={DURATION_OPTIONS}
                                                value={DURATION_OPTIONS.find((o) => o.id === plannedDuration) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<WriterPlannedDuration>) => {
                                                    setPlannedDuration(opt.id as WriterPlannedDuration);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Are you able to live with a flatmate?"
                                            helper="Shared flat in Liadi, Ikorodu (₦0 rent, 24/7 solar, Starlink Wi-Fi, laptops & paid AI provided)."
                                            filled={Boolean(flatmateOption)}
                                        >
                                            <PremiumDropdown
                                                fullWidth
                                                popoverWidth={460}
                                                colorTheme={BRAND}
                                                label="Select..."
                                                options={YES_NO_OPTIONS}
                                                value={YES_NO_OPTIONS.find((o) => o.id === flatmateOption) || null}
                                                renderOption={renderCleanDropdownOption}
                                                onChange={(opt: PremiumDropdownOption<'yes' | 'no'>) => {
                                                    setFlatmateOption(opt.id as 'yes' | 'no');
                                                    setPageError(null);
                                                }}
                                            />
                                            {flatmateOption === 'no' && (
                                                <Box
                                                    sx={{
                                                        mt: 1.5,
                                                        p: 1.5,
                                                        borderRadius: '12px',
                                                        bgcolor: 'rgba(180, 83, 9, 0.08)',
                                                        border: '1px solid rgba(180, 83, 9, 0.24)',
                                                        fontSize: '0.84rem',
                                                        lineHeight: 1.5,
                                                        color: '#78350F',
                                                    }}
                                                >
                                                    Batch 3 is a shared on-site flat in Ikorodu. If that won&apos;t work for you,{' '}
                                                    <Box
                                                        component="button"
                                                        type="button"
                                                        onClick={() => {
                                                            setOptOutInitialReason('shared_flat');
                                                            setOptOutDialogOpen(true);
                                                        }}
                                                        sx={{
                                                            p: 0,
                                                            border: 'none',
                                                            bgcolor: 'transparent',
                                                            color: '#92400E',
                                                            fontFamily: 'inherit',
                                                            fontSize: 'inherit',
                                                            fontWeight: 700,
                                                            textDecoration: 'underline',
                                                            cursor: 'pointer',
                                                            display: 'inline',
                                                        }}
                                                    >
                                                        close your draft &amp; skip follow-ups
                                                    </Box>
                                                    .
                                                </Box>
                                            )}
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Tell us about one boy or young man you grew up with whose life turned out completely differently from what everyone expected — what changed his path?"
                                            helper="Write 2–4 plain sentences with a first name or nickname (e.g., 'My classmate Tunde topped math in SS2, then dropped out in 200L after...')."
                                            filled={boyWordCount >= 15}
                                            rightMeta={
                                                <Typography sx={{ fontSize: '0.8rem', color: MUTED, flexShrink: 0 }}>
                                                    {boyWordCount} words
                                                </Typography>
                                            }
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                multiline
                                                minRows={4}
                                                colorTheme={BRAND}
                                                label="Your story (15+ words)"
                                                value={boyStoryText}
                                                onChange={(e) => {
                                                    setBoyStoryText(e.target.value);
                                                    setPageError(null);
                                                }}
                                                slotProps={{
                                                    htmlInput: {
                                                        onPaste: () => setBoyStoryPasted(true),
                                                    },
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Use any AI tool to find out who founded this company (Darkpore Media Africa / FoodNerve) and paste a brief summary (~20 words)."
                                            required
                                            helper="Paste a concise 1-sentence summary (~20 words) from ChatGPT, Gemini, Claude, or Perplexity."
                                            filled={countWords(aiFounderSearchText) >= 5}
                                            rightMeta={
                                                <Typography sx={{ fontSize: '0.8rem', color: MUTED, flexShrink: 0 }}>
                                                    {countWords(aiFounderSearchText)} words
                                                </Typography>
                                            }
                                        >
                                            <PremiumTextField
                                                fullWidth
                                                multiline
                                                minRows={2}
                                                colorTheme={BRAND}
                                                label="Paste your ~20-word summary"
                                                value={aiFounderSearchText}
                                                onChange={(e) => {
                                                    setAiFounderSearchText(e.target.value);
                                                    setPageError(null);
                                                }}
                                            />
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Name one thing almost everyone in Nigeria believes about education or success that you think is completely wrong — and why (60-second video)."
                                            helper="Record directly with your camera right here, upload a video file, or paste a Google Drive / YouTube Unlisted link."
                                            filled={Boolean(videoUrl.trim()) && isValidHttpUrl(videoUrl)}
                                        >
                                            <Box sx={{ display: 'grid', gap: 1.75 }}>
                                                <PremiumDropdown
                                                    fullWidth
                                                    popoverWidth={520}
                                                    colorTheme={BRAND}
                                                    label="Choose submission method..."
                                                    options={VIDEO_METHOD_OPTIONS}
                                                    value={VIDEO_METHOD_OPTIONS.find((o) => o.id === videoTab) || null}
                                                    renderOption={renderCleanDropdownOption}
                                                    onChange={(opt: PremiumDropdownOption<'record' | 'upload' | 'link'>) => {
                                                        setVideoTab(opt.id as 'record' | 'upload' | 'link');
                                                        setPageError(null);
                                                    }}
                                                />

                                                {videoTab === 'record' && (
                                                    <InlineVideoRecorder
                                                        brandColor={BRAND}
                                                        uploading={videoUploading}
                                                        uploadProgress={videoProgress}
                                                        uploadedUrl={videoMethod === 'r2_upload' ? videoUrl : ''}
                                                        uploadedFileName={videoFileName}
                                                        uploadError={videoError}
                                                        onVideoReady={handleVideoUpload}
                                                        onClearVideo={() => {
                                                            setVideoUrl('');
                                                            setVideoFileName('');
                                                            setVideoError(null);
                                                        }}
                                                    />
                                                )}

                                                {videoTab === 'upload' && (
                                                    <Box>
                                                        <Box
                                                            component="label"
                                                            sx={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                gap: 1.5,
                                                                px: 2,
                                                                py: 1.65,
                                                                borderRadius: '12px',
                                                                border: `1.5px dashed ${
                                                                    videoUrl && videoMethod === 'r2_upload'
                                                                        ? BRAND
                                                                        : 'rgba(17, 24, 39, 0.22)'
                                                                }`,
                                                                bgcolor: '#FAFBFA',
                                                                cursor: 'pointer',
                                                            }}
                                                        >
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                                                <Upload size={18} color={BRAND} />
                                                                <Typography noWrap sx={{ fontSize: '0.88rem', color: INK, fontWeight: 500 }}>
                                                                    {videoFileName || 'Add file (MP4, MOV, WEBM · max 50 MB)'}
                                                                </Typography>
                                                            </Box>
                                                            <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: BRAND, flexShrink: 0 }}>
                                                                {videoUploading ? `${videoProgress}%` : videoUrl ? 'Uploaded ✓' : 'Add file'}
                                                            </Typography>
                                                            <input
                                                                hidden
                                                                type="file"
                                                                accept="video/mp4,video/quicktime,video/webm,video/x-m4v,.mp4,.mov,.webm,.m4v"
                                                                onChange={(e) => handleVideoUpload(e.target.files?.[0])}
                                                            />
                                                        </Box>
                                                        {videoUploading && (
                                                            <LinearProgress
                                                                variant="determinate"
                                                                value={videoProgress}
                                                                sx={{
                                                                    mt: 1,
                                                                    height: 4,
                                                                    borderRadius: 99,
                                                                    '& .MuiLinearProgress-bar': { bgcolor: BRAND },
                                                                }}
                                                            />
                                                        )}
                                                        {videoError && (
                                                            <Typography sx={{ mt: 0.75, fontSize: '0.82rem', color: DANGER }}>
                                                                {videoError}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                )}

                                                {videoTab === 'link' && (
                                                    <PremiumTextField
                                                        fullWidth
                                                        colorTheme={BRAND}
                                                        label="Google Drive or YouTube Unlisted link (Anyone with the link)"
                                                        value={videoUrl}
                                                        onChange={(e) => {
                                                            setVideoUrl(e.target.value);
                                                            setPageError(null);
                                                        }}
                                                    />
                                                )}
                                            </Box>
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Proof of School & Age"
                                            required
                                            helper="Upload a Student ID, course form, admission letter, or ID document (PDF or image, max 10 MB)."
                                            filled={Boolean(schoolAgeProofUrl.trim())}
                                        >
                                            <Box
                                                component="label"
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1.5,
                                                    px: 2,
                                                    py: 1.65,
                                                    borderRadius: '12px',
                                                    border: `1.5px dashed ${schoolAgeProofUrl ? BRAND : 'rgba(17, 24, 39, 0.22)'}`,
                                                    bgcolor: '#FAFBFA',
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                                    <Upload size={18} color={BRAND} />
                                                    <Typography noWrap sx={{ fontSize: '0.88rem', color: INK, fontWeight: 500 }}>
                                                        {proofFileName || 'Add file (PDF, JPG, PNG, WEBP)'}
                                                    </Typography>
                                                </Box>
                                                <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: BRAND, flexShrink: 0 }}>
                                                    {proofUploading ? `${proofProgress}%` : schoolAgeProofUrl ? 'Uploaded ✓' : 'Add file'}
                                                </Typography>
                                                <input
                                                    hidden
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                                                    onChange={(e) => handleProofUpload(e.target.files?.[0])}
                                                />
                                            </Box>
                                            {proofError && (
                                                <Typography sx={{ mt: 0.75, fontSize: '0.82rem', color: DANGER }}>
                                                    {proofError}
                                                </Typography>
                                            )}
                                        </QuestionCard>

                                        <QuestionCard
                                            title="Know another sharp student or recent graduate who should apply?"
                                            required={false}
                                            helper="Completely optional — add up to 3 friends and send them a direct invite."
                                            filled={referrals.some(
                                                (r) => r.friendName.trim() || r.friendEmail.trim() || r.friendWhatsapp.trim()
                                            )}
                                        >
                                            <Box sx={{ display: 'grid', gap: 1.75 }}>
                                                {referrals.map((row, idx) => {
                                                    const waInvite = formatNigeriaWhatsAppLink(
                                                        row.friendWhatsapp,
                                                        `Hey ${row.friendName.trim() || 'friend'}, check out FoodNerve's paid writers residency (₦25k/week + rent-free Ikorodu flat): https://foodnerve.com/writers`
                                                    );
                                                    return (
                                                        <Box
                                                            key={row.id}
                                                            sx={{
                                                                p: 2,
                                                                borderRadius: '14px',
                                                                border: `1px solid ${BORDER}`,
                                                                bgcolor: '#FAFBFA',
                                                                display: 'grid',
                                                                gap: 1.5,
                                                            }}
                                                        >
                                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: MUTED }}>
                                                                    Friend {idx + 1}
                                                                </Typography>
                                                                <Box
                                                                    component="button"
                                                                    type="button"
                                                                    aria-label="Remove friend"
                                                                    onClick={() => removeReferralRow(row.id)}
                                                                    sx={{ border: 'none', bgcolor: 'transparent', color: MUTED, cursor: 'pointer' }}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </Box>
                                                            </Box>

                                                            <PremiumTextField
                                                                fullWidth
                                                                colorTheme={BRAND}
                                                                label="Friend's Name"
                                                                value={row.friendName}
                                                                onChange={(e) => updateReferralRow(row.id, { friendName: e.target.value })}
                                                            />
                                                            <PremiumTextField
                                                                fullWidth
                                                                colorTheme={BRAND}
                                                                label="Friend's WhatsApp Number"
                                                                value={row.friendWhatsapp}
                                                                onChange={(e) => updateReferralRow(row.id, { friendWhatsapp: e.target.value })}
                                                            />
                                                            <PremiumTextField
                                                                fullWidth
                                                                type="email"
                                                                colorTheme={BRAND}
                                                                label="Friend's Email Address"
                                                                value={row.friendEmail}
                                                                onChange={(e) => updateReferralRow(row.id, { friendEmail: e.target.value })}
                                                            />

                                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                                                <PremiumButton
                                                                    type="button"
                                                                    baseColor={BRAND}
                                                                    variant={row.inviteStatus === 'email_sent' ? 'outlined' : 'filled'}
                                                                    disabled={row.sending || row.inviteStatus === 'email_sent'}
                                                                    onClick={() => handleSendReferralInvite(row)}
                                                                    sx={{ py: '7px', px: '18px', fontSize: '0.82rem' }}
                                                                >
                                                                    {row.sending
                                                                        ? 'Sending…'
                                                                        : row.inviteStatus === 'email_sent'
                                                                          ? '✓ Invite Email Sent'
                                                                          : 'Send Email Invite'}
                                                                </PremiumButton>
                                                                <PremiumButton
                                                                    type="button"
                                                                    variant="outlined"
                                                                    baseColor={BRAND}
                                                                    onClick={() => window.open(waInvite, '_blank', 'noopener,noreferrer')}
                                                                    sx={{ py: '7px', px: '18px', fontSize: '0.82rem' }}
                                                                >
                                                                    Ping on WhatsApp
                                                                </PremiumButton>
                                                            </Box>

                                                            {row.error && (
                                                                <Typography sx={{ fontSize: '0.8rem', color: DANGER }}>{row.error}</Typography>
                                                            )}
                                                        </Box>
                                                    );
                                                })}

                                                {referrals.length < 3 && (
                                                    <Box>
                                                        <PremiumButton
                                                            type="button"
                                                            variant="outlined"
                                                            baseColor={BRAND}
                                                            startIcon={<Plus size={16} />}
                                                            onClick={addReferralRow}
                                                        >
                                                            {referrals.length === 0 ? 'Add a friend (optional)' : 'Add another friend'}
                                                        </PremiumButton>
                                                    </Box>
                                                )}
                                            </Box>
                                        </QuestionCard>
                                    </>
                                )}

                                {/* PAGE 4 */}
                                {page === 4 && (
                                    <QuestionCard
                                        title="Confirm you understand and accept all residency terms"
                                        helper="Every item must be checked before submitting."
                                        filled={allPerksChecked}
                                    >
                                        <Box sx={{ display: 'grid' }}>
                                            {PERK_ITEMS.map((item, idx) => {
                                                const checked = confirmedPerks[item.key];
                                                return (
                                                    <Box
                                                        key={item.key}
                                                        component="button"
                                                        type="button"
                                                        onClick={() =>
                                                            setConfirmedPerks((prev) => ({
                                                                ...prev,
                                                                [item.key]: !prev[item.key],
                                                            }))
                                                        }
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'flex-start',
                                                            gap: 1.5,
                                                            py: 1.75,
                                                            px: 0.5,
                                                            border: 'none',
                                                            borderTop: idx === 0 ? `1px solid ${BORDER}` : 'none',
                                                            borderBottom: `1px solid ${BORDER}`,
                                                            bgcolor: 'transparent',
                                                            textAlign: 'left',
                                                            cursor: 'pointer',
                                                        }}
                                                    >
                                                        <Box
                                                            sx={{
                                                                mt: 0.25,
                                                                width: 20,
                                                                height: 20,
                                                                borderRadius: '6px',
                                                                border: `1.5px solid ${checked ? BRAND : 'rgba(17, 24, 39, 0.28)'}`,
                                                                bgcolor: checked ? BRAND : '#FFFFFF',
                                                                color: '#FFFFFF',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {checked && <Check size={13} strokeWidth={3} />}
                                                        </Box>
                                                        <Box>
                                                            <Typography sx={{ fontSize: '0.94rem', fontWeight: 600, color: INK }}>
                                                                {item.title}
                                                            </Typography>
                                                            <Typography sx={{ fontSize: '0.84rem', color: MUTED, mt: 0.25 }}>
                                                                {item.detail}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                );
                                            })}
                                        </Box>
                                    </QuestionCard>
                                )}
                            </Box>
                        </Box>

                        {/* Validation / Submit Error */}
                        {(pageError || submitError) && (
                            <Box
                                sx={{
                                    p: 1.6,
                                    borderRadius: '14px',
                                    bgcolor: '#FFFFFF',
                                    border: `1.5px solid ${DANGER}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1,
                                    color: DANGER,
                                }}
                            >
                                <AlertCircle size={17} />
                                <Typography sx={{ fontSize: '0.88rem', fontWeight: 600 }}>
                                    {submitError || pageError}
                                </Typography>
                            </Box>
                        )}

                        {/* Google Forms Action Bar: Red Clear Icon Left, Navigation Right */}
                        <Box
                            sx={{
                                pt: 1,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1.5,
                            }}
                        >
                            <Box
                                component="button"
                                type="button"
                                aria-label="Clear form"
                                onClick={() => {
                                    if (window.confirm('Clear all fields in this form?')) {
                                        handleClearForm();
                                    }
                                }}
                                disabled={submitting}
                                sx={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 0.75,
                                    height: 44,
                                    px: 1.6,
                                    borderRadius: '12px',
                                    color: DANGER,
                                    bgcolor: 'rgba(220, 38, 38, 0.06)',
                                    border: '1.5px solid rgba(220, 38, 38, 0.25)',
                                    fontFamily: 'inherit',
                                    fontWeight: 700,
                                    fontSize: '0.84rem',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    opacity: submitting ? 0.5 : 1,
                                    transition: 'all 0.16s ease',
                                    '&:hover': {
                                        bgcolor: 'rgba(220, 38, 38, 0.12)',
                                        borderColor: DANGER,
                                    },
                                }}
                            >
                                <RotateCcw size={16} />
                                <span>Clear form</span>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                {page > 1 && (
                                    <PremiumButton
                                        type="button"
                                        variant="outlined"
                                        baseColor={BRAND}
                                        disabled={submitting}
                                        startIcon={<ArrowLeft size={16} />}
                                        onClick={handleBack}
                                    >
                                        Back
                                    </PremiumButton>
                                )}

                                {page < 4 ? (
                                    <PremiumButton
                                        type="button"
                                        variant="filled"
                                        baseColor={BRAND}
                                        endIcon={<ArrowRight size={16} />}
                                        onClick={handleNext}
                                    >
                                        Next
                                    </PremiumButton>
                                ) : (
                                    <PremiumButton
                                        type="button"
                                        variant="filled"
                                        baseColor={BRAND}
                                        disabled={!allPerksChecked || submitting}
                                        startIcon={
                                            submitting ? <CircularProgress size={16} color="inherit" /> : undefined
                                        }
                                        onClick={handleSubmit}
                                    >
                                        {submitting ? 'Submitting…' : 'Submit'}
                                    </PremiumButton>
                                )}
                            </Box>
                        </Box>
                    </Box>
                )}
            </Container>

            {showFloatingOptOut && (
                <Box
                    role="region"
                    aria-label="Opt out of follow-up messages"
                    sx={{
                        position: 'fixed',
                        bottom: { xs: 14, sm: 20 },
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: 'calc(100% - 24px)',
                        maxWidth: 600,
                        zIndex: 1050,
                        bgcolor: 'rgba(255, 255, 255, 0.96)',
                        backdropFilter: 'blur(12px)',
                        border: `1px solid ${BORDER}`,
                        borderRadius: '16px',
                        boxShadow: '0 10px 30px rgba(17, 24, 39, 0.12)',
                        px: { xs: 1.75, sm: 2.25 },
                        py: 1.25,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 1.25,
                    }}
                >
                    <Typography sx={{ fontSize: '0.84rem', color: INK, lineHeight: 1.4 }}>
                        <strong>We follow up on unfinished forms.</strong>{' '}
                        <Box component="span" sx={{ color: MUTED }}>
                            Changed your mind?
                        </Box>
                    </Typography>
                    <PremiumButton
                        type="button"
                        variant="outlined"
                        baseColor={BRAND}
                        onClick={() => {
                            setOptOutInitialReason(undefined);
                            setOptOutDialogOpen(true);
                        }}
                        sx={{ py: '6px', px: '14px', fontSize: '0.82rem', flexShrink: 0 }}
                    >
                        Opt out in 1 tap
                    </PremiumButton>
                </Box>
            )}

            <Dialog
                open={optOutDialogOpen}
                onClose={() => setOptOutDialogOpen(false)}
                maxWidth="sm"
                fullWidth
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: '18px',
                            p: { xs: 0.5, sm: 1 },
                            bgcolor: '#FFFFFF',
                        },
                    },
                }}
            >
                <DialogContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                    {optOutDialogOpen && (
                        <WriterOptOutSheet
                            key={optOutInitialReason || 'default'}
                            applicationId={draftCredentials?.applicationId}
                            draftToken={draftCredentials?.draftToken}
                            firstName={firstName}
                            initialReasonCode={optOutInitialReason}
                            requireVerification={
                                !draftCredentials?.applicationId || !draftCredentials?.draftToken
                            }
                            onCancel={() => setOptOutDialogOpen(false)}
                            onCompleted={(result) => {
                                if (debounceTimerRef.current !== null) {
                                    window.clearTimeout(debounceTimerRef.current);
                                    debounceTimerRef.current = null;
                                }
                                withdrawnRef.current = true;
                                setWithdrawnState({
                                    reason: result.reasonCode,
                                    futureBatchOk: result.futureBatchOk,
                                });
                                setSaveState('idle');
                                setOptOutDialogOpen(false);
                                scrollToTop();
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </Box>
    );
}
