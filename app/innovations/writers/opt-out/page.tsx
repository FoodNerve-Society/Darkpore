'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, CircularProgress, Container, Typography } from '@mui/material';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import PremiumButton from '@/components/PremiumButton';
import PremiumTextField from '@/components/PremiumTextField';
import WriterOptOutSheet from '../WriterOptOutSheet';
import {
    getProspectOptOutContext,
    getWriterOptOutContext,
    optOutWriterProspect,
} from '@/lib/actions/writers';
import { parseWithdrawReason } from '@/lib/writers/draftStages';

const BRAND = '#1B5E20';
const INK = '#111827';
const MUTED = '#6B7280';
const BORDER = 'rgba(17, 24, 39, 0.09)';
const DRAFT_STORAGE_KEY = 'foodnerve_writers_application_draft_v1';
const SUBMITTED_TOKEN_KEY = 'foodnerve_writers_submitted_token_v1';

const WHATSAPP_RAPHAEL_URL =
    'https://wa.me/2349050737183?text=' +
    encodeURIComponent('Hi Raphael, I have a question about my FoodNerve Writers role.');

type PageState =
    | { status: 'loading' }
    | { status: 'blocked'; firstName?: string }
    | {
          status: 'already_withdrawn';
          firstName?: string;
          withdrawReason?: string | null;
          futureBatchOk?: boolean | null;
      }
    | {
          status: 'ready_token';
          applicationId: string;
          draftToken: string;
          firstName?: string;
      }
    | {
          status: 'ready_prospect';
          prospectId: string;
          token: string;
          firstName?: string;
      }
    | {
          status: 'prospect_opted_out';
          firstName?: string;
          already: boolean;
      }
    | { status: 'ready_verify' };

function readStoredTokenPair(key: string): { id: string; token: string } | null {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { applicationId?: string; draftToken?: string };
        const id = parsed.applicationId?.trim() || '';
        const token = parsed.draftToken?.trim() || '';
        return id && token ? { id, token } : null;
    } catch {
        return null;
    }
}

export default function WritersOptOutPage() {
    const [pageState, setPageState] = useState<PageState>({ status: 'loading' });
    const [prospectNote, setProspectNote] = useState('');
    const [prospectSubmitting, setProspectSubmitting] = useState(false);
    const [prospectError, setProspectError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function loadContext() {
            await Promise.resolve();
            if (cancelled) return;

            const params = new URLSearchParams(window.location.search);
            const urlProspectId = params.get('prospectId')?.trim() || '';
            const urlId = params.get('id')?.trim() || '';
            const urlToken = params.get('token')?.trim() || '';

            if (urlProspectId && urlToken) {
                try {
                    const ctx = await getProspectOptOutContext(urlProspectId, urlToken);
                    if (cancelled) return;

                    if (!ctx.found) {
                        setPageState({ status: 'ready_verify' });
                        return;
                    }
                    if (ctx.alreadyOptedOut) {
                        setPageState({
                            status: 'prospect_opted_out',
                            firstName: ctx.firstName,
                            already: true,
                        });
                        return;
                    }

                    setPageState({
                        status: 'ready_prospect',
                        prospectId: urlProspectId,
                        token: urlToken,
                        firstName: ctx.firstName,
                    });
                } catch {
                    if (!cancelled) setPageState({ status: 'ready_verify' });
                }
                return;
            }

            const pair =
                urlId && urlToken
                    ? { id: urlId, token: urlToken }
                    : readStoredTokenPair(DRAFT_STORAGE_KEY) ||
                      readStoredTokenPair(SUBMITTED_TOKEN_KEY);

            if (!pair) {
                if (!cancelled) setPageState({ status: 'ready_verify' });
                return;
            }

            try {
                const ctx = await getWriterOptOutContext(pair.id, pair.token);
                if (cancelled) return;

                if (!ctx.found) {
                    setPageState({ status: 'ready_verify' });
                    return;
                }
                if (ctx.blockedActiveHire) {
                    setPageState({ status: 'blocked', firstName: ctx.firstName });
                    return;
                }
                if (ctx.alreadyWithdrawn) {
                    setPageState({
                        status: 'already_withdrawn',
                        firstName: ctx.firstName,
                        withdrawReason: ctx.withdrawReason,
                        futureBatchOk: ctx.futureBatchOk,
                    });
                    return;
                }

                setPageState({
                    status: 'ready_token',
                    applicationId: pair.id,
                    draftToken: pair.token,
                    firstName: ctx.firstName,
                });
            } catch {
                if (!cancelled) setPageState({ status: 'ready_verify' });
            }
        }

        void loadContext();

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <Box
            sx={{
                minHeight: '100vh',
                bgcolor: '#F8FAFC',
                pt: { xs: 14, md: 16.5 },
                pb: { xs: 10, md: 14 },
                fontFamily: plusJakartaSans.style.fontFamily,
            }}
        >
            <Container maxWidth="sm" sx={{ maxWidth: '580px !important', px: { xs: 2, sm: 3 } }}>
                <Box
                    sx={{
                        bgcolor: '#FFFFFF',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: '18px',
                        p: { xs: 2.75, sm: 4 },
                        boxShadow: '0 2px 14px rgba(17, 24, 39, 0.04)',
                    }}
                >
                    {pageState.status === 'loading' && (
                        <Box
                            sx={{
                                py: 5,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 1.5,
                            }}
                        >
                            <CircularProgress size={26} sx={{ color: BRAND }} />
                            <Typography sx={{ fontSize: '0.9rem', color: MUTED }}>
                                Checking your form details…
                            </Typography>
                        </Box>
                    )}

                    {pageState.status === 'blocked' && (
                        <Box sx={{ display: 'grid', gap: 1.75 }}>
                            <Typography
                                sx={{
                                    fontFamily: plusJakartaSans.style.fontFamily,
                                    fontSize: '1.25rem',
                                    fontWeight: 800,
                                    color: INK,
                                }}
                            >
                                Let&apos;s handle this directly{pageState.firstName ? `, ${pageState.firstName}` : ''}
                            </Typography>
                            <Typography sx={{ fontSize: '0.93rem', color: MUTED, lineHeight: 1.6 }}>
                                Your profile is already active with our team. Please message Raphael directly on WhatsApp at{' '}
                                <strong style={{ color: INK }}>+234 905 073 7183</strong> so we can sort this out properly.
                            </Typography>
                            <Box>
                                <PremiumButton
                                    type="button"
                                    baseColor={BRAND}
                                    startIcon={<MessageCircle size={17} />}
                                    onClick={() =>
                                        window.open(WHATSAPP_RAPHAEL_URL, '_blank', 'noopener,noreferrer')
                                    }
                                >
                                    Message Raphael on WhatsApp
                                </PremiumButton>
                            </Box>
                        </Box>
                    )}

                    {pageState.status === 'already_withdrawn' && (() => {
                        const parsed = parseWithdrawReason(pageState.withdrawReason);
                        return (
                            <Box sx={{ display: 'grid', gap: 1.5 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: BRAND }}>
                                    <CheckCircle2 size={24} />
                                    <Typography
                                        sx={{
                                            fontFamily: plusJakartaSans.style.fontFamily,
                                            fontSize: '1.2rem',
                                            fontWeight: 800,
                                            color: INK,
                                        }}
                                    >
                                        Follow-up messages are already stopped.
                                    </Typography>
                                </Box>
                                <Typography sx={{ fontSize: '0.92rem', color: MUTED, lineHeight: 1.6 }}>
                                    {pageState.firstName ? `You're all set, ${pageState.firstName}. ` : "You're all set. "}
                                    {parsed.label
                                        ? `Reason saved: ${parsed.label}${parsed.note ? ` (${parsed.note})` : ''}. `
                                        : ''}
                                    {pageState.futureBatchOk
                                        ? 'We noted that we can check back with you for a future batch.'
                                        : 'If you ever change your mind, you can reopen your draft on the form page.'}
                                </Typography>
                                <Box sx={{ pt: 0.5 }}>
                                    <Link href="/writers" style={{ textDecoration: 'none' }}>
                                        <PremiumButton variant="outlined" baseColor={BRAND}>
                                            Go to Writers Form
                                        </PremiumButton>
                                    </Link>
                                </Box>
                            </Box>
                        );
                    })()}

                    {pageState.status === 'ready_token' && (
                        <WriterOptOutSheet
                            applicationId={pageState.applicationId}
                            draftToken={pageState.draftToken}
                            firstName={pageState.firstName}
                            requireVerification={false}
                        />
                    )}

                    {pageState.status === 'ready_prospect' && (
                        <Box
                            component="form"
                            noValidate
                            onSubmit={async (e: React.FormEvent) => {
                                e.preventDefault();
                                setProspectError(null);
                                setProspectSubmitting(true);
                                try {
                                    const res = await optOutWriterProspect({
                                        prospectId: pageState.prospectId,
                                        token: pageState.token,
                                        customNote: prospectNote.trim() || undefined,
                                    });
                                    if (!res.success) {
                                        setProspectError(
                                            res.error || 'Could not update your email setting. Please try again.'
                                        );
                                        setProspectSubmitting(false);
                                        return;
                                    }
                                    setProspectSubmitting(false);
                                    setPageState({
                                        status: 'prospect_opted_out',
                                        firstName: res.firstName || pageState.firstName,
                                        already: Boolean(res.alreadyOptedOut),
                                    });
                                } catch (err: unknown) {
                                    setProspectError(
                                        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
                                    );
                                    setProspectSubmitting(false);
                                }
                            }}
                            sx={{ display: 'grid', gap: 2 }}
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
                                    Stop FoodNerve invite emails{pageState.firstName ? `, ${pageState.firstName}` : ''}?
                                </Typography>
                                <Typography sx={{ fontSize: '0.9rem', color: MUTED, mt: 0.6, lineHeight: 1.5 }}>
                                    Tap the button below and we will take you off our Writers invite list right away.
                                </Typography>
                            </Box>

                            <PremiumTextField
                                fullWidth
                                colorTheme={BRAND}
                                label="Optional note (if you want to share why)"
                                value={prospectNote}
                                onChange={(e) => setProspectNote(e.target.value.slice(0, 140))}
                                slotProps={{
                                    htmlInput: {
                                        maxLength: 140,
                                    },
                                }}
                            />

                            {prospectError && (
                                <Alert severity="error" sx={{ borderRadius: '12px' }}>
                                    {prospectError}
                                </Alert>
                            )}

                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
                                <PremiumButton
                                    type="submit"
                                    variant="filled"
                                    baseColor={BRAND}
                                    disabled={prospectSubmitting}
                                    startIcon={
                                        prospectSubmitting ? (
                                            <CircularProgress size={16} color="inherit" />
                                        ) : undefined
                                    }
                                >
                                    {prospectSubmitting ? 'Saving…' : 'Stop invite emails'}
                                </PremiumButton>
                            </Box>
                        </Box>
                    )}

                    {pageState.status === 'prospect_opted_out' && (
                        <Box sx={{ display: 'grid', gap: 1.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: BRAND }}>
                                <CheckCircle2 size={24} />
                                <Typography
                                    sx={{
                                        fontFamily: plusJakartaSans.style.fontFamily,
                                        fontSize: '1.2rem',
                                        fontWeight: 800,
                                        color: INK,
                                    }}
                                >
                                    {pageState.already
                                        ? 'Invite emails are already stopped.'
                                        : 'Invite emails are now stopped.'}
                                </Typography>
                            </Box>
                            <Typography sx={{ fontSize: '0.92rem', color: MUTED, lineHeight: 1.6 }}>
                                {pageState.firstName ? `Thanks, ${pageState.firstName}. ` : 'Thanks. '}
                                You will not get more FoodNerve Batch 3 invite emails.
                            </Typography>
                            <Box sx={{ pt: 0.5 }}>
                                <Link href="/writers" style={{ textDecoration: 'none' }}>
                                    <PremiumButton variant="outlined" baseColor={BRAND}>
                                        Go to Writers Form
                                    </PremiumButton>
                                </Link>
                            </Box>
                        </Box>
                    )}

                    {pageState.status === 'ready_verify' && (
                        <WriterOptOutSheet requireVerification />
                    )}
                </Box>

                <Typography
                    sx={{
                        mt: 2.25,
                        textAlign: 'center',
                        fontSize: '0.82rem',
                        color: MUTED,
                    }}
                >
                    Prefer to update your answers instead?{' '}
                    <Link
                        href="/writers"
                        style={{
                            color: BRAND,
                            fontWeight: 600,
                            textDecoration: 'underline',
                        }}
                    >
                        Return to form
                    </Link>
                </Typography>
            </Container>
        </Box>
    );
}
