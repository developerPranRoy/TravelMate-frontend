const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Duffel sends local times without an offset ("2026-12-20T14:42:00").
 * Parsing those with `new Date()` can shift the clock, so the strings are
 * sliced directly — what the airport clock says is what we show.
 */
export function formatTime(value: string | null): string {
  if (!value) return '--:--';
  return value.slice(11, 16);
}

export function formatDate(value: string | null): string {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return value.slice(0, 10);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** ISO-8601 duration ("PT2H35M") to something readable ("2h 35m"). */
export function formatDuration(iso: string | null): string {
  if (!iso) return '';
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(iso);
  if (!match) return iso;
  const [, days, hours, minutes] = match;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  return parts.join(' ') || '0m';
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function stopsLabel(segmentCount: number): string {
  const stops = Math.max(segmentCount - 1, 0);
  if (stops === 0) return 'Direct';
  return `${stops} stop${stops > 1 ? 's' : ''}`;
}
