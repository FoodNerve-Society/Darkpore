'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
    Box,
    Typography,
    LinearProgress,
    CircularProgress,
    keyframes,
} from '@mui/material';
import {
    Video,
    Circle,
    Square,
    RotateCcw,
    SwitchCamera,
    Upload,
    X,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';
import PremiumButton from '@/components/PremiumButton';

const INK = '#111827';
const MUTED = '#6B7280';
const DANGER = '#DC2626';
const BORDER = 'rgba(17, 24, 39, 0.12)';
const DEFAULT_MAX_RECORD_SECONDS = 75;

const recPulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
`;

function formatTimer(totalSec: number): string {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function pickSupportedMimeType(): string {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
        return '';
    }
    const candidates = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
    ];
    for (const mime of candidates) {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return '';
}

export interface InlineVideoRecorderProps {
    brandColor: string;
    uploading: boolean;
    uploadProgress: number;
    uploadedUrl: string;
    uploadedFileName: string;
    uploadError: string | null;
    onVideoReady: (file: File) => Promise<boolean | void> | boolean | void;
    onClearVideo: () => void;
    maxRecordSeconds?: number;
}

type RecorderPhase = 'idle' | 'starting' | 'preview' | 'recording' | 'review';

export default function InlineVideoRecorder({
    brandColor,
    uploading,
    uploadProgress,
    uploadedUrl,
    uploadedFileName,
    uploadError,
    onVideoReady,
    onClearVideo,
    maxRecordSeconds = DEFAULT_MAX_RECORD_SECONDS,
}: InlineVideoRecorderProps) {
    const effectiveMaxRecordSeconds =
        Number.isFinite(maxRecordSeconds) && maxRecordSeconds >= 10
            ? Math.floor(maxRecordSeconds)
            : DEFAULT_MAX_RECORD_SECONDS;
    const [phase, setPhase] = useState<RecorderPhase>('idle');
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [elapsedSec, setElapsedSec] = useState<number>(0);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
    const [recordedMime, setRecordedMime] = useState<string>('video/webm');
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const liveVideoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<BlobPart[]>([]);
    const timerRef = useRef<number | null>(null);
    const previewUrlRef = useRef<string | null>(null);

    const stopTimer = () => {
        if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };

    const stopStream = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (liveVideoRef.current) {
            liveVideoRef.current.srcObject = null;
        }
    };

    const revokePreview = () => {
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = null;
        }
        setPreviewUrl(null);
    };

    useEffect(() => {
        return () => {
            stopTimer();
            if (recorderRef.current && recorderRef.current.state !== 'inactive') {
                try {
                    recorderRef.current.stop();
                } catch {}
            }
            stopStream();
            revokePreview();
        };
    }, []);

    useEffect(() => {
        if ((phase === 'preview' || phase === 'recording') && liveVideoRef.current && streamRef.current) {
            liveVideoRef.current.srcObject = streamRef.current;
            liveVideoRef.current.play().catch(() => {});
        }
    }, [phase]);

    const openCamera = async (mode: 'user' | 'environment' = facingMode) => {
        setCameraError(null);
        if (
            typeof navigator === 'undefined' ||
            !navigator.mediaDevices ||
            typeof navigator.mediaDevices.getUserMedia !== 'function' ||
            typeof MediaRecorder === 'undefined'
        ) {
            setCameraError(
                'In-browser camera recording is unavailable on this browser or device. Choose Upload video file or Paste link above instead.'
            );
            return;
        }

        stopTimer();
        stopStream();
        revokePreview();
        setRecordedBlob(null);
        setElapsedSec(0);
        setPhase('starting');

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: mode,
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: true,
            });
            streamRef.current = stream;
            setPhase('preview');
        } catch (err: any) {
            const msg = String(err?.name || err?.message || '');
            if (msg.includes('NotAllowedError') || msg.includes('Permission')) {
                setCameraError(
                    'Camera or microphone permission was denied. Allow access in your browser settings or choose Upload video file / Paste link above instead.'
                );
            } else {
                setCameraError(
                    'Could not access your camera and microphone right now. Try choosing Upload video file or Paste link above instead.'
                );
            }
            setPhase('idle');
        }
    };

    const handleFlipCamera = async () => {
        if (phase !== 'preview') return;
        const nextMode = facingMode === 'user' ? 'environment' : 'user';
        setFacingMode(nextMode);
        await openCamera(nextMode);
    };

    const stopRecording = () => {
        stopTimer();
        const rec = recorderRef.current;
        if (rec && rec.state !== 'inactive') {
            try {
                rec.stop();
            } catch {}
        }
    };

    const startRecording = () => {
        const stream = streamRef.current;
        if (!stream) return;

        setCameraError(null);
        chunksRef.current = [];
        setElapsedSec(0);

        const chosenMime = pickSupportedMimeType();
        let recorder: MediaRecorder;
        try {
            recorder = chosenMime
                ? new MediaRecorder(stream, {
                      mimeType: chosenMime,
                      videoBitsPerSecond: 1_200_000,
                  })
                : new MediaRecorder(stream, {
                      videoBitsPerSecond: 1_200_000,
                  });
        } catch {
            try {
                recorder = new MediaRecorder(stream);
            } catch {
                setCameraError(
                    'This browser cannot record video directly. Please choose Upload video file or Paste link above instead.'
                );
                stopStream();
                setPhase('idle');
                return;
            }
        }

        recorder.ondataavailable = (evt) => {
            if (evt.data && evt.data.size > 0) {
                chunksRef.current.push(evt.data);
            }
        };

        recorder.onstop = () => {
            stopTimer();
            const rawMime = recorder.mimeType || chosenMime || 'video/webm';
            const cleanBaseMime = rawMime.split(';')[0].trim().toLowerCase() || 'video/webm';
            const finalMime = cleanBaseMime.includes('mp4') ? 'video/mp4' : 'video/webm';
            const blob = new Blob(chunksRef.current, { type: finalMime });

            stopStream();
            revokePreview();

            if (blob.size <= 0) {
                setCameraError('No video data was captured. Please try recording again.');
                setPhase('idle');
                return;
            }

            const url = URL.createObjectURL(blob);
            previewUrlRef.current = url;
            setRecordedBlob(blob);
            setRecordedMime(finalMime);
            setPreviewUrl(url);
            setPhase('review');
        };

        recorderRef.current = recorder;
        recorder.start(250);
        setPhase('recording');

        const startedAt = Date.now();
        timerRef.current = window.setInterval(() => {
            const sec = Math.min(effectiveMaxRecordSeconds, Math.floor((Date.now() - startedAt) / 1000));
            setElapsedSec(sec);
            if (sec >= effectiveMaxRecordSeconds) {
                stopRecording();
            }
        }, 250);
    };

    const handleCancel = () => {
        stopTimer();
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
            recorderRef.current.onstop = null;
            try {
                recorderRef.current.stop();
            } catch {}
        }
        stopStream();
        revokePreview();
        setRecordedBlob(null);
        setElapsedSec(0);
        setPhase('idle');
    };

    const handleUploadRecorded = async () => {
        if (!recordedBlob || uploading) return;
        const ext = recordedMime.includes('mp4') ? 'mp4' : 'webm';
        const file = new File([recordedBlob], `contrarian-video-${Date.now()}.${ext}`, {
            type: recordedMime,
        });
        const ok = await onVideoReady(file);
        if (ok !== false) {
            revokePreview();
            setRecordedBlob(null);
            setPhase('idle');
        }
    };

    if (uploadedUrl && phase === 'idle') {
        return (
            <Box
                sx={{
                    p: 2,
                    borderRadius: '14px',
                    border: `1.5px solid ${brandColor}`,
                    bgcolor: '#FFFFFF',
                    display: 'grid',
                    gap: 1.5,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: brandColor, minWidth: 0 }}>
                        <CheckCircle2 size={18} />
                        <Typography noWrap sx={{ fontSize: '0.88rem', fontWeight: 700, color: INK }}>
                            Video recorded &amp; uploaded{uploadedFileName ? ` (${uploadedFileName})` : ''} ✓
                        </Typography>
                    </Box>
                    <PremiumButton
                        type="button"
                        variant="outlined"
                        baseColor={brandColor}
                        startIcon={<RotateCcw size={15} />}
                        onClick={() => {
                            onClearVideo();
                            openCamera(facingMode);
                        }}
                        sx={{ py: '6px', px: '14px', fontSize: '0.8rem' }}
                    >
                        Record a new video
                    </PremiumButton>
                </Box>

                <Box
                    component="video"
                    controls
                    playsInline
                    preload="metadata"
                    src={uploadedUrl}
                    sx={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        maxHeight: 280,
                        borderRadius: '12px',
                        bgcolor: '#0F172A',
                        objectFit: 'contain',
                    }}
                />
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'grid', gap: 1.5 }}>
            {phase === 'idle' && (
                <Box
                    sx={{
                        p: 2.25,
                        borderRadius: '14px',
                        border: `1.5px dashed rgba(17, 24, 39, 0.22)`,
                        bgcolor: '#FAFBFA',
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        justifyContent: 'space-between',
                        gap: 1.5,
                    }}
                >
                    <Box sx={{ display: 'grid', gap: 0.35 }}>
                        <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, color: INK }}>
                            Record directly with your camera
                        </Typography>
                        <Typography sx={{ fontSize: '0.8rem', color: MUTED }}>
                            {effectiveMaxRecordSeconds > DEFAULT_MAX_RECORD_SECONDS
                                ? `Record up to ${Math.round(effectiveMaxRecordSeconds / 60)} minutes right here without leaving the page.`
                                : 'Record your 60-second response right here — no need to leave the page.'}
                        </Typography>
                    </Box>
                    <PremiumButton
                        type="button"
                        variant="filled"
                        baseColor={brandColor}
                        startIcon={<Video size={16} />}
                        onClick={() => openCamera(facingMode)}
                        sx={{ flexShrink: 0, py: '9px', px: '18px', fontSize: '0.86rem' }}
                    >
                        Open Camera to Record
                    </PremiumButton>
                </Box>
            )}

            {phase === 'starting' && (
                <Box
                    sx={{
                        p: 3,
                        borderRadius: '14px',
                        border: `1.5px solid ${BORDER}`,
                        bgcolor: '#0F172A',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 1.25,
                        aspectRatio: '16 / 9',
                        maxHeight: 260,
                    }}
                >
                    <CircularProgress size={20} color="inherit" />
                    <Typography sx={{ fontSize: '0.88rem', fontWeight: 600 }}>
                        Opening camera &amp; microphone…
                    </Typography>
                </Box>
            )}

            {(phase === 'preview' || phase === 'recording') && (
                <Box sx={{ display: 'grid', gap: 1.25 }}>
                    <Box
                        sx={{
                            position: 'relative',
                            borderRadius: '14px',
                            overflow: 'hidden',
                            bgcolor: '#0F172A',
                            aspectRatio: '16 / 9',
                            border: `1.5px solid ${phase === 'recording' ? DANGER : BORDER}`,
                        }}
                    >
                        <Box
                            component="video"
                            ref={liveVideoRef}
                            autoPlay
                            playsInline
                            muted
                            sx={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                transform: facingMode === 'user' ? 'scaleX(-1)' : 'none',
                                display: 'block',
                            }}
                        />

                        {phase === 'recording' && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: 12,
                                    left: 12,
                                    px: 1.25,
                                    py: 0.5,
                                    borderRadius: '999px',
                                    bgcolor: 'rgba(17, 24, 39, 0.78)',
                                    color: '#FFFFFF',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 0.85,
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: '50%',
                                        bgcolor: DANGER,
                                        animation: `${recPulse} 1s infinite`,
                                    }}
                                />
                                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.02em' }}>
                                    REC {formatTimer(elapsedSec)} / {formatTimer(effectiveMaxRecordSeconds)}
                                </Typography>
                            </Box>
                        )}
                    </Box>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                        {phase === 'preview' ? (
                            <>
                                <PremiumButton
                                    type="button"
                                    variant="filled"
                                    baseColor={DANGER}
                                    startIcon={<Circle size={14} fill="currentColor" />}
                                    onClick={startRecording}
                                    sx={{ py: '8px', px: '18px', fontSize: '0.85rem' }}
                                >
                                    Start Recording
                                </PremiumButton>
                                <PremiumButton
                                    type="button"
                                    variant="outlined"
                                    baseColor={brandColor}
                                    startIcon={<SwitchCamera size={16} />}
                                    onClick={handleFlipCamera}
                                    sx={{ py: '8px', px: '14px', fontSize: '0.84rem' }}
                                >
                                    Flip Camera
                                </PremiumButton>
                                <PremiumButton
                                    type="button"
                                    variant="outlined"
                                    baseColor={MUTED}
                                    startIcon={<X size={15} />}
                                    onClick={handleCancel}
                                    sx={{ py: '8px', px: '14px', fontSize: '0.84rem' }}
                                >
                                    Cancel
                                </PremiumButton>
                            </>
                        ) : (
                            <PremiumButton
                                type="button"
                                variant="filled"
                                baseColor={DANGER}
                                startIcon={<Square size={14} fill="currentColor" />}
                                onClick={stopRecording}
                                sx={{ py: '8px', px: '20px', fontSize: '0.85rem' }}
                            >
                                Stop Recording
                            </PremiumButton>
                        )}
                    </Box>
                </Box>
            )}

            {phase === 'review' && previewUrl && (
                <Box sx={{ display: 'grid', gap: 1.25 }}>
                    <Box
                        component="video"
                        controls
                        playsInline
                        src={previewUrl}
                        sx={{
                            width: '100%',
                            aspectRatio: '16 / 9',
                            maxHeight: 300,
                            borderRadius: '14px',
                            bgcolor: '#0F172A',
                            border: `1.5px solid ${BORDER}`,
                            objectFit: 'contain',
                        }}
                    />

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        <Typography sx={{ fontSize: '0.8rem', color: MUTED, fontWeight: 600 }}>
                            {recordedBlob ? `Clip ready · ${formatFileSize(recordedBlob.size)} (${formatTimer(elapsedSec)})` : 'Preview ready'}
                        </Typography>

                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            <PremiumButton
                                type="button"
                                variant="outlined"
                                baseColor={brandColor}
                                disabled={uploading}
                                startIcon={<RotateCcw size={15} />}
                                onClick={() => openCamera(facingMode)}
                                sx={{ py: '7px', px: '14px', fontSize: '0.83rem' }}
                            >
                                Re-record
                            </PremiumButton>
                            <PremiumButton
                                type="button"
                                variant="filled"
                                baseColor={brandColor}
                                disabled={uploading || !recordedBlob}
                                startIcon={uploading ? <CircularProgress size={15} color="inherit" /> : <Upload size={15} />}
                                onClick={handleUploadRecorded}
                                sx={{ py: '7px', px: '16px', fontSize: '0.84rem' }}
                            >
                                {uploading ? `Uploading ${uploadProgress}%` : 'Use & Upload Video'}
                            </PremiumButton>
                        </Box>
                    </Box>

                    {uploading && (
                        <LinearProgress
                            variant="determinate"
                            value={uploadProgress}
                            sx={{
                                height: 4,
                                borderRadius: 99,
                                '& .MuiLinearProgress-bar': { bgcolor: brandColor },
                            }}
                        />
                    )}
                </Box>
            )}

            {(cameraError || uploadError) && (
                <Box
                    sx={{
                        p: 1.25,
                        borderRadius: '10px',
                        bgcolor: 'rgba(220, 38, 38, 0.06)',
                        border: '1px solid rgba(220, 38, 38, 0.25)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 0.9,
                        color: DANGER,
                    }}
                >
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <Typography sx={{ fontSize: '0.81rem', lineHeight: 1.45 }}>
                        {uploadError || cameraError}
                    </Typography>
                </Box>
            )}
        </Box>
    );
}
