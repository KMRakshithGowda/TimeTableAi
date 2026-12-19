import { PublicHoliday, UniversityResult } from '../types';

const FALLBACK_HOLIDAYS: Record<string, PublicHoliday[]> = {
  IN: [
    { date: '2026-01-26', localName: 'Republic Day', name: 'Republic Day', countryCode: 'IN' },
    { date: '2026-08-15', localName: 'Independence Day', name: 'Independence Day', countryCode: 'IN' },
    { date: '2026-10-02', localName: 'Gandhi Jayanti', name: 'Gandhi Jayanti', countryCode: 'IN' },
    { date: '2026-12-25', localName: 'Christmas Day', name: 'Christmas Day', countryCode: 'IN' },
  ],
  US: [
    { date: '2026-01-01', localName: "New Year's Day", name: "New Year's Day", countryCode: 'US' },
    { date: '2026-07-04', localName: 'Independence Day', name: 'Independence Day', countryCode: 'US' },
    { date: '2026-11-26', localName: 'Thanksgiving Day', name: 'Thanksgiving Day', countryCode: 'US' },
    { date: '2026-12-25', localName: 'Christmas Day', name: 'Christmas Day', countryCode: 'US' },
  ],
};

/**
 * Agent 3: Public Data & Holiday Agent
 * Uses Nager.Date Public Holidays API (free, no key required)
 */
export async function fetchPublicHolidays(
  year: number,
  countryCode: string
): Promise<{ holidays: PublicHoliday[]; source: 'live-api' | 'fallback' }> {
  const code = (countryCode || 'IN').toUpperCase();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`,
      { signal: controller.signal, next: { revalidate: 86400 } }
    );
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Nager.Date returned ${res.status}`);
    }
    const data = (await res.json()) as PublicHoliday[];
    if (Array.isArray(data) && data.length > 0) {
      return { holidays: data, source: 'live-api' };
    }
    throw new Error('Empty holiday response');
  } catch {
    return {
      holidays: FALLBACK_HOLIDAYS[code] ?? FALLBACK_HOLIDAYS.IN,
      source: 'fallback',
    };
  }
}

/**
 * Uses Hipolabs University Domains API (free, no key required)
 */
export async function searchUniversities(
  query: string,
  country?: string
): Promise<UniversityResult[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const params = new URLSearchParams();
    if (query.trim()) params.set('name', query.trim());
    if (country?.trim()) params.set('country', country.trim());

    const res = await fetch(
      `http://universities.hipolabs.com/search?${params.toString()}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!res.ok) return [];
    const data = (await res.json()) as UniversityResult[];
    return Array.isArray(data) ? data.slice(0, 8) : [];
  } catch {
    return [];
  }
}
