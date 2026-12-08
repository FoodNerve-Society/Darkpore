'use client';

import React, { useState } from 'react';
import {
    Alert,
    Box,
    CircularProgress,
    FormControlLabel,
    Switch,
    Typography,
    alpha,
} from '@mui/material';
import { Check, CheckCircle2 } from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import PremiumButton from '@/components/PremiumButton';
import PremiumTextField from '@/components/PremiumTextField';
import { withdrawWriterApplication } from '@/lib/actions/writers';
import {
    WRITER_WITHDRAW_REASON_OPTIONS,
    type WriterWithdrawReasonCode,
} from '@/lib/writers/draftStages';

const BRAND = '#1B5E20';
const INK = '#111827';
const MUTED = '#6B7280';
const BORDER = 'rgba(17, 24, 39, 0.10)';

type SelectableReasonCode = Exclude<WriterWithdrawReasonCode, 'closed_by_reviewer'>;

export interface WriterOptOutSheetProps {
    applicationId?: string;
    draftToken?: string;
    firstName?: string;
    initialReasonCode?: SelectableReasonCode;
    requireVerification?: boolean;
    onCompleted?: (result: {
        reasonCode: string;
        futureBatchOk: boolean;
        firstName?: string;
    }) => void;
    onCancel?: () => void;
}

export default function WriterOptOutSheet({
    applicationId,
    draftToken,
    firstName,
    initialReasonCode,
    requireVerification = false,
    onCompleted,
    onCancel,
}: WriterOptOutSheetProps) {
    const [reasonCode, setReasonCode] = useState<SelectableReasonCode | ''>(
        initialReasonCode ?? ''
    );
    const [futureBatchOk, setFutureBatchOk] = useState<boolean>(
        initialReasonCode === 'exams_schedule'
    );
    const [customNote, setCustomNote] = useState('');
    const [email, setEmail] = useState('');
    const [phoneLast4, setPhoneLast4] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [completedResult, setCompletedResult] = useState<{
        reasonCode: string;
        futureBatchOk: boolean;
        firstName?: string;
    } | null>(null);

    const handleSelectReason = (code: SelectableReasonCode) => {
        setReasonCode(code);
        setFutureBatchOk(code === 'exams_schedule');
        setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (requireVerification) {
            const cleanEmail = email.trim();
            if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                setError('Please enter the email address you used on the form.');
                return;
            }
        }

        if (!reasonCode) {
            setError('Please pick one reason above.');
            return;
        }

        setSubmitting(true);
        try {
            const cleanedLast4 = phoneLast4.replace(/\D/g, '').slice(-4);
            const res = await withdrawWriterApplication({
                applicationId: applicationId || undefined,
                draftToken: draftToken || undefined,
                email: requireVerification ? email.trim() : undefined,
                phoneLast4: requireVerification && cleanedLast4 ? cleanedLast4 : undefined,
                reasonCode,
                customNote: customNote.trim() || undefined,
                futureBatchOk,
            });

            if (!res.success) {
                setError(res.error || 'Could not update your form right now. Please try again.');
                setSubmitting(false);
                return;
            }

            const result = {
                reasonCode,
                futureBatchOk,
                firstName: res.firstName || firstName,
            };
            setSubmitting(false);
            setCompletedResult(result);
            onCompleted?.(result);
        } catch (err: any) {
            setError(err?.message || 'Something went wrong. Please try again.');
            setSubmitting(false);
        }
    };

    if (completedResult) {
        const displayName = completedResult.firstName?.trim();
        return (
            <Box
                sx={{
                    fontFamily: plusJakartaSans.style.fontFamily,
                    bgcolor: '#FFFFFF',
                    borderRadius: '14px',
                    p: { xs: 2.5, sm: 3 },
                    border: `1px solid ${BORDER}`,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: BRAND, mb: 1.25 }}>
                    <CheckCircle2 size={22} />
                    <Typography
                        sx={{
                            fontFamily: plusJakartaSans.style.fontFamily,
                            fontSize: '1.15rem',
                            fontWeight: 700,
                            color: INK,
                        }}
                    >
                        Follow-up messages are stopped.
                    </Typography>
                </Box>
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontSize: '0.92rem',
                        color: MUTED,
                        lineHeight: 1.6,
                    }}
                >
                    Thanks{displayName ? `, ${displayName}` : ''}. We closed your form so we won&apos;t keep chasing you.
                    {completedResult.futureBatchOk
                        ? ' We noted that we can still check back with you for a future batch.'
                        : ''}
                </Typography>
            </Box>
        );
    }

    return (
        <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
                fontFamily: plusJakartaSans.style.fontFamily,
                display: 'grid',
                gap: 2,
            }}
        >
            <Box>
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontSize: { xs: '1.2rem', sm: '1.35rem' },
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                        color: INK,
                        lineHeight: 1.25,
                    }}
                >
                    No worries{firstName ? `, ${firstName}` : ''} — what made you stop?
                </Typography>
                <Typography
                    sx={{
                        fontFamily: plusJakartaSans.style.fontFamily,
                        fontSize: '0.9rem',
                        color: MUTED,
                        mt: 0.6,
                        lineHeight: 1.5,
                    }}
                >
                    Pick one and we won&apos;t keep chasing you about this form.
                </Typography>
            </Box>

            {requireVerification && (
                <Box
                    sx={{
                        p: 2,
                        borderRadius: '14px',
                        bgcolor: '#F9FAFB',
                        border: `1px solid ${BORDER}`,
                        display: 'grid',
                        gap: 1.5,
                    }}
                >
                    <PremiumTextField
                        fullWidth
                        type="email"
                        colorTheme={BRAND}
                        label="Email address you used"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setError(null);
                        }}
                    />
                    <PremiumTextField
                        fullWidth
                        colorTheme={BRAND}
                        label="Last 4 digits of your WhatsApp number"
                        value={phoneLast4}
                        onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setPhoneLast4(digits);
                            setError(null);
                        }}
                        slotProps={{
                            htmlInput: {
                                inputMode: 'numeric',
                                maxLength: 4,
                            },
                        }}
                    />
                </Box>
            )}

            <Box sx={{ display: 'grid', gap: 1 }}>
                {WRITER_WITHDRAW_REASON_OPTIONS.map((opt) => {
                    const selected = reasonCode === opt.code;
                    return (
                        <Box
                            key={opt.code}
                            component="button"
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSelectReason(opt.code)}
                            sx={{
                                width: '100%',
                                textAlign: 'left',
                                px: 2,
                                py: 1.35,
                                borderRadius: '14px',
                                border: `1.5px solid ${selected ? BRAND : BORDER}`,
                                bgcolor: selected ? '#EDF7ED' : '#FFFFFF',
                                color: INK,
                                fontFamily: plusJakartaSans.style.fontFamily,
                                fontSize: '0.92rem',
                                fontWeight: selected ? 700 : 500,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1.5,
                                transition: 'background-color 0.16s ease, border-color 0.16s ease',
                                '&:hover': {
                                    borderColor: selected ? BRAND : alpha(BRAND, 0.45),
                                    bgcolor: selected ? '#EDF7ED' : '#FAFBFA',
                                },
                                '&:focus-visible': {
                                    outline: `2px solid ${BRAND}`,
                                    outlineOffset: '2px',
                                },
                            }}
                        >
                            <span>{opt.label}</span>
                            {selected && (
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
                })}
            </Box>

            {reasonCode === 'exams_schedule' && (
                <Box
                    sx={{
                        px: 2,
                        py: 1.15,
                        borderRadius: '14px',
                        bgcolor: '#F0FDF4',
                        border: `1px solid ${alpha(BRAND, 0.24)}`,
                    }}
                >
                    <FormControlLabel
                        sx={{ m: 0, alignItems: 'center', gap: 1 }}
                        control={
                            <Switch
                                checked={futureBatchOk}
                                onChange={(_, checked) => setFutureBatchOk(checked)}
                                sx={{
                                    '& .MuiSwitch-switchBase.Mui-checked': {
                                        color: BRAND,
                                    },
                                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                                        backgroundColor: BRAND,
                                    },
                                }}
                            />
                        }
                        label={
                            <Typography
                                sx={{
                                    fontFamily: plusJakartaSans.style.fontFamily,
                                    fontSize: '0.86rem',
                                    fontWeight: 600,
                                    color: INK,
                                    lineHeight: 1.4,
                                }}
                            >
                                You can still check back with me in a future batch (e.g. January)
                            </Typography>
                        }
                    />
                </Box>
            )}

            <Box>
                <PremiumTextField
                    fullWidth
                    colorTheme={BRAND}
                    label="Anything else? (optional)"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value.slice(0, 140))}
                    slotProps={{
                        htmlInput: {
                            maxLength: 140,
                        },
                    }}
                />
                {customNote.length > 0 && (
                    <Typography
                        sx={{
                            fontFamily: plusJakartaSans.style.fontFamily,
                            fontSize: '0.74rem',
                            color: MUTED,
                            textAlign: 'right',
                            mt: 0.4,
                        }}
                    >
                        {customNote.length}/140
                    </Typography>
                )}
            </Box>

            {error && (
                <Alert severity="error" sx={{ borderRadius: '12px' }}>
                    {error}
                </Alert>
            )}

            <Box
                sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 1.25,
                    pt: 0.25,
                }}
            >
                <PremiumButton
                    type="submit"
                    variant="filled"
                    baseColor={BRAND}
                    disabled={submitting}
                    startIcon={
                        submitting ? <CircularProgress size={16} color="inherit" /> : undefined
                    }
                >
                    {submitting ? 'Saving…' : 'Stop messages & close my form'}
                </PremiumButton>

                {onCancel && (
                    <PremiumButton
                        type="button"
                        variant="text"
                        baseColor={MUTED}
                        disabled={submitting}
                        onClick={onCancel}
                    >
                        Keep my form
                    </PremiumButton>
                )}
            </Box>
        </Box>
    );
}
