'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { useParams, useSearchParams } from 'next/navigation';
import { useSociety } from '@/context/SocietyContext';
import UserCommandContainer from '@/components/profile/UserCommandContainer';
import OrgCommandContainer from '@/components/profile/OrgCommandContainer';
import type { ProfileBlockId } from '@/components/profile/UserSettingsBackstage';

type OrgBlockId =
  | 'talent'
  | 'roster'
  | 'compliance'
  | 'governance'
  | 'activity'
  | 'contributors';

const VALID_USER_BLOCKS = new Set<ProfileBlockId>([
  'identity',
  'wallet',
  'quests',
  'credentials',
  'wiki',
  'security',
  'compliance',
]);

const VALID_ORG_BLOCKS = new Set<OrgBlockId>([
  'talent',
  'roster',
  'compliance',
  'governance',
  'activity',
  'contributors',
]);

function CommandCenterContent() {
  const { profile } = useSociety();
  const params = useParams();
  const searchParams = useSearchParams();
  const tenant = params.tenant as string;

  const blockParam = useMemo<ProfileBlockId | null>(() => {
    const raw = searchParams.get('block');
    if (raw && VALID_USER_BLOCKS.has(raw as ProfileBlockId)) {
      return raw as ProfileBlockId;
    }
    return null;
  }, [searchParams]);

  const orgBlockParam = useMemo<OrgBlockId | undefined>(() => {
    const raw = searchParams.get('orgBlock');
    if (raw && VALID_ORG_BLOCKS.has(raw as OrgBlockId)) {
      return raw as OrgBlockId;
    }
    return undefined;
  }, [searchParams]);

  const [activeView, setActiveView] = useState<'split' | 'user' | 'org'>(() => {
    if (orgBlockParam) return 'org';
    if (blockParam) return 'user';
    return 'split';
  });

  if (!profile) {
    return (
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress sx={{ color: '#3b82f6' }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: { xs: 2, md: 4 },
        pt: { xs: 2, md: 4 },
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 3,
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* USER CONTAINER */}
        <Box
          onClickCapture={() => {
            if (activeView === 'split') setActiveView('user');
          }}
          sx={{
            flex:
              activeView === 'split'
                ? 1
                : activeView === 'user'
                  ? { xs: 1, md: 8 }
                  : { xs: '0 0 auto', md: 2 },
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            minHeight: { xs: activeView === 'org' ? '74px' : 0, md: 0 },
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            height: activeView === 'org' ? { xs: '74px', md: '100%' } : '100%',
          }}
        >
          <UserCommandContainer
            tenant={tenant}
            username={profile.username || profile.uid}
            isActive={activeView === 'user'}
            isCollapsed={activeView === 'org'}
            initialModalBlock={blockParam}
            onActivate={() =>
              setActiveView(activeView === 'user' ? 'split' : 'user')
            }
          />
        </Box>

        {/* ORG CONTAINER */}
        <Box
          onClickCapture={() => {
            if (activeView === 'split') setActiveView('org');
          }}
          sx={{
            flex:
              activeView === 'split'
                ? 1
                : activeView === 'org'
                  ? { xs: 1, md: 8 }
                  : { xs: '0 0 auto', md: 2 },
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            minHeight: { xs: activeView === 'user' ? '74px' : 0, md: 0 },
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            height: activeView === 'user' ? { xs: '74px', md: '100%' } : '100%',
          }}
        >
          <OrgCommandContainer
            tenant={tenant}
            isActive={activeView === 'org'}
            isCollapsed={activeView === 'user'}
            initialOrgBlock={orgBlockParam}
            onActivate={() =>
              setActiveView(activeView === 'org' ? 'split' : 'org')
            }
          />
        </Box>
      </Box>
    </Box>
  );
}

export default function CommandCenterLayout() {
  return (
    <Suspense
      fallback={
        <Box
          sx={{
            display: 'flex',
            height: '100vh',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CircularProgress sx={{ color: '#3b82f6' }} />
        </Box>
      }
    >
      <CommandCenterContent />
    </Suspense>
  );
}
