import { NextRequest, NextResponse } from 'next/server';
import { fetchPublicHolidays } from '@/lib/agents/public-data';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') ?? `${new Date().getFullYear()}`, 10);
  const country = searchParams.get('country') ?? 'IN';

  const result = await fetchPublicHolidays(year, country);
  return NextResponse.json(result);
}
