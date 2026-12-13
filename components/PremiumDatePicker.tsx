'use client';

import React, { useState, useRef } from 'react';
import { alpha, Popover, Box, Typography, IconButton, Button } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import PremiumTextField from './PremiumTextField';
import { format } from 'date-fns';

interface PremiumDatePickerProps {
  label: string;
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  fullWidth?: boolean;
  colorTheme?: string;
  minDate?: Date;
  maxDate?: Date;
  defaultViewYear?: number;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseLocalDate(raw: string): Date | null {
  if (!raw) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month &&
      d.getDate() === day
    ) {
      return d;
    }
    return null;
  }
  const fallback = new Date(raw);
  return Number.isNaN(fallback.getTime())
    ? null
    : new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function PremiumDatePicker({
  label,
  value,
  onChange,
  fullWidth = true,
  colorTheme = '#3b82f6',
  minDate,
  maxDate,
  defaultViewYear,
}: PremiumDatePickerProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const anchorRef = useRef<HTMLDivElement>(null);

  const today = startOfDay(new Date());
  const currentYear = today.getFullYear();
  const minDay = minDate ? startOfDay(minDate) : null;
  const maxDay = maxDate ? startOfDay(maxDate) : null;

  const minYear = minDay ? minDay.getFullYear() : 1940;
  const maxYear = maxDay ? maxDay.getFullYear() : currentYear + 10;

  const parsedValue = parseLocalDate(value);

  const [viewYear, setViewYear] = useState<number>(() => {
    if (parsedValue) return parsedValue.getFullYear();
    const initial = defaultViewYear ?? currentYear;
    return Math.min(maxYear, Math.max(minYear, initial));
  });

  const [viewMonth, setViewMonth] = useState<number>(() => {
    if (parsedValue) return parsedValue.getMonth();
    return defaultViewYear ? 0 : today.getMonth();
  });

  const isDateDisabled = (candidate: Date): boolean => {
    const day = startOfDay(candidate);
    if (minDay && day < minDay) return true;
    if (maxDay && day > maxDay) return true;
    return false;
  };

  const handleOpen = () => {
    if (parsedValue) {
      setViewYear(parsedValue.getFullYear());
      setViewMonth(parsedValue.getMonth());
    } else if (defaultViewYear) {
      setViewYear(Math.min(maxYear, Math.max(minYear, defaultViewYear)));
      setViewMonth(0);
    } else {
      const clampedYear = Math.min(maxYear, Math.max(minYear, currentYear));
      setViewYear(clampedYear);
      setViewMonth(today.getMonth());
    }
    setAnchorEl(anchorRef.current);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleDateSelect = (newValue: Date | null) => {
    if (newValue && !Number.isNaN(newValue.getTime())) {
      if (isDateDisabled(newValue)) return;
      onChange({ target: { value: formatYmd(newValue) } });
    } else {
      onChange({ target: { value: '' } });
    }
    setAnchorEl(null);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > minYear) {
        setViewYear(viewYear - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < maxYear) {
        setViewYear(viewYear + 1);
        setViewMonth(0);
      }
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const yearOptions: number[] = [];
  if (maxDay && !minDay) {
    // Newest-first for DOB pickers so users reach birth years in a single tap
    for (let y = maxYear; y >= minYear; y -= 1) {
      yearOptions.push(y);
    }
  } else {
    for (let y = minYear; y <= maxYear; y += 1) {
      yearOptions.push(y);
    }
  }

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(d);
  }

  const todaySelectable = !isDateDisabled(today);
  const canPrev = viewYear > minYear || viewMonth > 0;
  const canNext = viewYear < maxYear || viewMonth < 11;

  const displayValue = parsedValue ? format(parsedValue, 'dd MMM yyyy') : '';

  return (
    <>
      <Box ref={anchorRef} sx={{ width: fullWidth ? '100%' : 'auto', position: 'relative' }}>
        <PremiumTextField
          colorTheme={colorTheme}
          fullWidth={fullWidth}
          label={label}
          value={displayValue}
          onClick={handleOpen}
          InputProps={{
            readOnly: true,
            style: { cursor: 'pointer' },
          }}
          sx={{
            cursor: 'pointer',
            '& .MuiInputBase-root': { cursor: 'pointer' },
            '& .MuiInputBase-input': {
              cursor: 'pointer',
              pr: value ? '68px' : '42px',
            },
          }}
        />

        {value && (
          <IconButton
            type="button"
            aria-label="Clear date"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ target: { value: '' } });
            }}
            sx={{
              position: 'absolute',
              right: 40,
              top: '50%',
              transform: 'translateY(-50%)',
              color: alpha('#0f172a', 0.45),
              p: 0.4,
              '&:hover': {
                color: '#0f172a',
                bgcolor: alpha('#0f172a', 0.06),
              },
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}

        <CalendarMonthIcon
          onClick={handleOpen}
          sx={{
            position: 'absolute',
            right: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: alpha(colorTheme, 0.65),
            fontSize: 22,
            cursor: 'pointer',
            transition: 'color 0.2s ease',
            '&:hover': { color: colorTheme },
          }}
        />
      </Box>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        disableScrollLock
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        sx={{
          zIndex: 1450,
          '& .MuiBackdrop-root, & .MuiModal-backdrop': {
            backgroundColor: 'transparent !important',
            backdropFilter: 'none !important',
            WebkitBackdropFilter: 'none !important',
          },
        }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              width: { xs: 312, sm: 336 },
              borderRadius: '20px',
              border: `1.5px solid ${alpha(colorTheme, 0.22)}`,
              bgcolor: '#FFFFFF !important',
              background: '#FFFFFF !important',
              backgroundImage: 'none !important',
              backdropFilter: 'none !important',
              boxShadow: `0 20px 60px ${alpha('#000', 0.18)}, 0 0 0 1px ${alpha(colorTheme, 0.1)}`,
              p: 2,
              overflow: 'hidden',
            },
          },
        }}
      >
        {/* Month & Year Fast Navigation Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 0.75,
            mb: 1.5,
          }}
        >
          <IconButton
            type="button"
            size="small"
            aria-label="Previous month"
            disabled={!canPrev}
            onClick={handlePrevMonth}
            sx={{
              color: colorTheme,
              borderRadius: '10px',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              '&:hover': { bgcolor: alpha(colorTheme, 0.08) },
            }}
          >
            <ChevronLeftIcon fontSize="small" />
          </IconButton>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flex: 1, justifyContent: 'center' }}>
            <Box
              component="select"
              aria-label="Select month"
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              sx={{
                fontFamily: 'inherit',
                fontSize: '0.88rem',
                fontWeight: 700,
                color: '#0f172a',
                bgcolor: alpha(colorTheme, 0.07),
                border: `1px solid ${alpha(colorTheme, 0.22)}`,
                borderRadius: '10px',
                px: 1,
                py: 0.65,
                cursor: 'pointer',
                outline: 'none',
                '&:focus': {
                  borderColor: colorTheme,
                },
              }}
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </Box>

            <Box
              component="select"
              aria-label="Select year"
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              sx={{
                fontFamily: 'inherit',
                fontSize: '0.88rem',
                fontWeight: 700,
                color: '#0f172a',
                bgcolor: alpha(colorTheme, 0.07),
                border: `1px solid ${alpha(colorTheme, 0.22)}`,
                borderRadius: '10px',
                px: 1,
                py: 0.65,
                cursor: 'pointer',
                outline: 'none',
                '&:focus': {
                  borderColor: colorTheme,
                },
              }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Box>
          </Box>

          <IconButton
            type="button"
            size="small"
            aria-label="Next month"
            disabled={!canNext}
            onClick={handleNextMonth}
            sx={{
              color: colorTheme,
              borderRadius: '10px',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              '&:hover': { bgcolor: alpha(colorTheme, 0.08) },
            }}
          >
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Weekday Headers */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 0.5,
            mb: 0.75,
          }}
        >
          {WEEKDAYS.map((day) => (
            <Typography
              key={day}
              sx={{
                textAlign: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: alpha('#0f172a', 0.45),
                py: 0.3,
              }}
            >
              {day}
            </Typography>
          ))}
        </Box>

        {/* Day Grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 0.5,
          }}
        >
          {cells.map((dayNum, idx) => {
            if (dayNum === null) {
              return <Box key={`blank-${idx}`} sx={{ height: 38 }} />;
            }
            const candidate = new Date(viewYear, viewMonth, dayNum);
            const selected = isSameDay(candidate, parsedValue);
            const isToday = isSameDay(candidate, today);
            const disabled = isDateDisabled(candidate);

            return (
              <Box
                key={dayNum}
                component="button"
                type="button"
                disabled={disabled}
                onClick={() => handleDateSelect(candidate)}
                sx={{
                  height: 38,
                  width: '100%',
                  borderRadius: '10px',
                  border: selected
                    ? `1.5px solid ${colorTheme}`
                    : isToday
                      ? `1.5px solid ${alpha(colorTheme, 0.5)}`
                      : '1px solid transparent',
                  bgcolor: selected ? colorTheme : 'transparent',
                  color: selected
                    ? '#FFFFFF'
                    : disabled
                      ? alpha('#0f172a', 0.25)
                      : '#0f172a',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                  fontWeight: selected || isToday ? 700 : 500,
                  cursor: disabled ? 'default' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.14s ease, border-color 0.14s ease',
                  '&:hover': disabled
                    ? {}
                    : {
                        bgcolor: selected ? colorTheme : alpha(colorTheme, 0.11),
                        borderColor: selected ? colorTheme : alpha(colorTheme, 0.28),
                      },
                }}
              >
                {dayNum}
              </Box>
            );
          })}
        </Box>

        {/* Quick Footer */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mt: 1.5,
            pt: 1.25,
            borderTop: '1px solid rgba(15, 23, 42, 0.08)',
          }}
        >
          <Button
            type="button"
            size="small"
            onClick={() => handleDateSelect(null)}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.8rem',
              color: alpha('#0f172a', 0.6),
              minWidth: 0,
              px: 1,
            }}
          >
            Clear
          </Button>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {todaySelectable && (
              <Button
                type="button"
                size="small"
                onClick={() => handleDateSelect(today)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  color: colorTheme,
                  bgcolor: alpha(colorTheme, 0.08),
                  borderRadius: '8px',
                  px: 1.25,
                  '&:hover': { bgcolor: alpha(colorTheme, 0.15) },
                }}
              >
                Today
              </Button>
            )}
            <Button
              type="button"
              size="small"
              onClick={handleClose}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.8rem',
                color: '#0f172a',
                minWidth: 0,
                px: 1,
              }}
            >
              Close
            </Button>
          </Box>
        </Box>
      </Popover>
    </>
  );
}
