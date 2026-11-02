import resume from '../../resume.json';

export { resume };

export const SITE = {
  title: resume.basics.name,
  description: resume.basics.summary,
  email: resume.basics.email,
  nav: [
    { href: '/projects', label: 'Projects' },
    { href: '/notes', label: 'Notes' },
    { href: '/cv', label: 'CV' },
    { href: '/hire', label: 'Hire' },
  ],
  /**
   * Freelance availability. Flip `available` to false when booked:
   * the landing-page pitch button disappears and /hire says you are booked.
   */
  hire: {
    available: true,
    status: 'Have an idea?',
  },
};

/** "2024-11" -> "11/2024", matching the old Macchiato formatDate helper. */
export function formatMonth(date?: string): string {
  if (!date) return '';
  const [y, m] = date.split('-');
  return m ? `${m}/${y}` : y;
}

export function formatRange(start?: string, end?: string): string {
  if (!start) return '';
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`;
}

/** "2024-11" → "2025-12" ⇒ "1 yr 2 mos" (inclusive months, LinkedIn-style). Open end = build date. */
export function formatDuration(start?: string, end?: string): string {
  if (!start) return '';
  const [sy, sm = 1] = start.split('-').map(Number);
  const now = new Date();
  const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const months = Math.max(1, (ey - sy) * 12 + ((em ?? 12) - sm) + 1);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} yr${y > 1 ? 's' : ''}`, m && `${m} mo${m > 1 ? 's' : ''}`].filter(Boolean).join(' ');
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function readingTime(text: string): string {
  const words = text.trim().split(/\s+/).length;
  return `${Math.max(1, Math.round(words / 220))} min read`;
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
