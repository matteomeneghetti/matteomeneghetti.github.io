import resume from '../../resume.json';
import { CHAPTER_META } from '../data/site';

export { resume };

/** "2024-11" -> "11/2024" */
export function formatMonth(date?: string): string {
  if (!date) return '';
  const [y, m] = date.split('-');
  return m ? `${m}/${y}` : y;
}

export function formatRange(start?: string, end?: string): string {
  if (!start) return '';
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`;
}

/** "2024-11" -> "2025-12" => "1 yr 2 mos" (inclusive months). Open end = build date. */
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

export interface CompanyChapter {
  id: string;
  name: string;
  ongoing: boolean;
  startDate: string;
  endDate: string;
  range: string;
  duration: string;
  roles: typeof resume.work;
  stack: string;
  demo?: 'piccolo' | 'exor' | 'forcecast';
}

/** Group `resume.json` work entries by company (newest first) for the unified Experience timeline. */
export function getCompanyChapters(): CompanyChapter[] {
  const chapters: CompanyChapter[] = [];
  for (const entry of resume.work) {
    const existing = chapters.find((c) => c.name === entry.name);
    if (existing) {
      existing.roles.push(entry);
      if (entry.startDate < existing.startDate) existing.startDate = entry.startDate;
      if (!entry.endDate) existing.ongoing = true;
      else if (!existing.ongoing && entry.endDate > existing.endDate) existing.endDate = entry.endDate;
    } else {
      const meta = CHAPTER_META[entry.name];
      chapters.push({
        id: meta?.id ?? `chapter-${chapters.length + 1}`,
        name: entry.name,
        ongoing: !entry.endDate,
        startDate: entry.startDate,
        endDate: entry.endDate,
        range: '',
        duration: '',
        roles: [entry],
        stack: meta?.stack ?? '',
        demo: meta?.demo,
      });
    }
  }
  for (const ch of chapters) {
    ch.range = formatRange(ch.startDate, ch.ongoing ? undefined : ch.endDate);
    ch.duration = formatDuration(ch.startDate, ch.ongoing ? undefined : ch.endDate);
  }
  return chapters;
}
