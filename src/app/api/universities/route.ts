import { NextRequest, NextResponse } from 'next/server';
import { searchUniversities } from '@/lib/agents/public-data';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') ?? '';
  const country = searchParams.get('country') ?? '';

  if (!query.trim()) {
    return NextResponse.json({ universities: [] });
  }

  const universities = await searchUniversities(query, country);
  return NextResponse.json({ universities });
}
