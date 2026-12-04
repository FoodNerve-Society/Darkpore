'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ThemeProvider, CssBaseline } from '@mui/material';
import styles from '../darkpore.module.css';
import Navbar from './Navbar';
import Footer from './Footer';
import GravityCanvas from './GravityCanvas';
import { darkporeProTheme } from './darkporeProTokens';

/**
 * Route-aware shell for all `darkpore.com` routes.
 * - `/` and `/books/*` use the full-bleed InnHubs-Pro-inspired editorial layout (with their own floating pill navbar & luxury footer).
 * - Legacy dark routes (`/ventures`, `/thesis`, `/partners`, `/stress-test`, `/legal`) preserve their dark glass layout with zero visual regression.
 */
export default function DarkporeProShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const normalized = pathname.replace(/^\/darkpore/, '') || '/';

  const usesProEditorialShell =
    normalized === '/' || normalized === '/books' || normalized.startsWith('/books/');

  if (usesProEditorialShell) {
    return (
      <ThemeProvider theme={darkporeProTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    );
  }

  return (
    <div className={styles.body}>
      <GravityCanvas />
      <Navbar />
      <main className={styles.mainContainer}>{children}</main>
      <Footer />
    </div>
  );
}
