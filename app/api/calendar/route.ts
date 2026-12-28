import { NextResponse } from 'next/server';
import { fetchCalendarEvents } from '@/lib/actions/calendar';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;
  const sourceType = searchParams.get('sourceType') || undefined;
  const category = searchParams.get('category') || undefined;
  const limitStr = searchParams.get('limit');
  const rawTenant = request.headers.get('x-tenant-id') || 'foodnerve';
  const tenantId = rawTenant === 'food' ? 'foodnerve' : rawTenant;
  const limit = limitStr ? parseInt(limitStr, 10) : 50;

  const result = await fetchCalendarEvents({ tenantId, startDate, endDate, sourceType, category, limit });
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ events: result.events });
}
