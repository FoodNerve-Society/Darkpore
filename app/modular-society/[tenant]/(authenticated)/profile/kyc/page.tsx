'use client';

import React, { useEffect } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useRouter } from 'next/navigation';

export default function KYCRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/profile?block=compliance');
  }, [router]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: 2,
        p: 3,
      }}
    >
      <CircularProgress size={32} sx={{ color: '#059669' }} />
      <Typography sx={{ fontSize: '0.9rem', color: '#64748b' }}>
        Opening Agreements, ID &amp; Payouts...
      </Typography>
    </Box>
  );
}
