import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const DEFAULT_TARGET_ISO = '2026-12-08T19:00:00+01:00';
const DEFAULT_HEADER_LABEL = 'FOODNERVE OFFICE HOUR · TUE, DEC 8 · 7:00 PM WAT';
const DEFAULT_FOOTER_LABEL = 'Live countdown at open • Tuesday, Dec 8 • 7:00 PM (Lagos / WAT)';

function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawTarget = (searchParams.get('target') || DEFAULT_TARGET_ISO).trim();
  const headerLabel = (searchParams.get('label') || DEFAULT_HEADER_LABEL).trim().slice(0, 64);
  const footerLabel = (searchParams.get('footer') || DEFAULT_FOOTER_LABEL).trim().slice(0, 84);
  const parsedMs = Date.parse(rawTarget);
  const targetMs = Number.isFinite(parsedMs) ? parsedMs : Date.parse(DEFAULT_TARGET_ISO);
  const diffMs = targetMs - Date.now();

  const isBeforeMeeting = diffMs > 0;
  const isLiveWindow = diffMs <= 0 && diffMs > -90 * 60 * 1000;

  let totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  totalSeconds %= 86400;
  const hours = Math.floor(totalSeconds / 3600);
  totalSeconds %= 3600;
  const minutes = Math.floor(totalSeconds / 60);

  const slots = isBeforeMeeting
    ? days > 0
      ? [
          { value: padTwo(days), label: days === 1 ? 'DAY' : 'DAYS' },
          { value: padTwo(hours), label: 'HRS' },
          { value: padTwo(minutes), label: 'MIN' },
        ]
      : [
          { value: padTwo(hours), label: 'HRS' },
          { value: padTwo(minutes), label: 'MIN' },
        ]
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B221D',
          borderRadius: '14px',
          border: '2px solid #133C33',
          padding: '20px 26px',
          fontFamily: 'sans-serif',
          color: '#FFFFFF',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '1.4px',
              color: '#F5C451',
            }}
          >
            {headerLabel}
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: '#A7F3D0',
            }}
          >
            FOODNERVE BATCH 3
          </span>
        </div>

        {isBeforeMeeting ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            {slots.map((slot, index) => (
              <div
                key={slot.label}
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'baseline',
                    backgroundColor: '#133C33',
                    border: '1px solid #1F5B4E',
                    borderRadius: '10px',
                    padding: '8px 16px',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '36px',
                      fontWeight: 900,
                      color: '#F5C451',
                      lineHeight: 1,
                    }}
                  >
                    {slot.value}
                  </span>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#D1FAE5',
                    }}
                  >
                    {slot.label}
                  </span>
                </div>
                {index < slots.length - 1 && (
                  <span
                    style={{
                      fontSize: '28px',
                      fontWeight: 900,
                      color: '#6EE7B7',
                    }}
                  >
                    :
                  </span>
                )}
              </div>
            ))}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                marginLeft: '8px',
              }}
            >
              <span style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
                UNTIL CALL STARTS
              </span>
              <span style={{ fontSize: '12px', color: '#A7F3D0', marginTop: '3px' }}>
                Tap Join Google Meet below
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#133C33',
              border: '1px solid #1F5B4E',
              borderRadius: '10px',
              padding: '12px 18px',
            }}
          >
            <span
              style={{
                fontSize: '24px',
                fontWeight: 900,
                color: '#F5C451',
                letterSpacing: '0.6px',
              }}
            >
              {isLiveWindow
                ? 'LIVE NOW · JOIN GOOGLE MEET'
                : 'SESSION STARTED · WHATSAPP +234 905 073 7183'}
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <span style={{ fontSize: '11px', color: '#D1FAE5' }}>
            {footerLabel}
          </span>
          <span style={{ fontSize: '11px', color: '#6EE7B7', fontWeight: 700 }}>
            foodnerve.com
          </span>
        </div>
      </div>
    ),
    {
      width: 560,
      height: 160,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
        Expires: '0',
      },
    }
  );
}
