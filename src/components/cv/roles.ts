import { resume, formatRange, formatDuration } from '../../lib/resume';

export interface Role {
  i: number;
  company: string;
  url?: string;
  position: string;
  start: string;
  end?: string;
  ongoing: boolean;
  range: string;
  duration: string;
  summary?: string;
  highlights: string[];
  /** 0 = oldest … 1 = newest, drives the neutral→accent progression. */
  t: number;
}

/** Work entries from resume.json, oldest first. */
export function getRoles(): Role[] {
  const sorted = [...resume.work].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const n = sorted.length;
  return sorted.map((w, i) => ({
    i,
    company: w.name,
    url: w.url || undefined,
    position: w.position,
    start: w.startDate,
    end: w.endDate || undefined,
    ongoing: !w.endDate,
    range: formatRange(w.startDate, w.endDate),
    duration: formatDuration(w.startDate, w.endDate),
    summary: w.summary || undefined,
    highlights: w.highlights ?? [],
    t: n > 1 ? i / (n - 1) : 1,
  }));
}

/** The role selected by default: the most recently started one. */
export const defaultIndex = (roles: Role[]) => roles.length - 1;

/**
 * CSS-only selection: one hidden radio per role, placed before the views.
 * `#p-i:checked ~ … .p-panel-i` shows the matching panel; no JavaScript needed,
 * and arrow keys move between roles because they form a radio group.
 */
export function selectionCss(prefix: string, n: number): string {
  let css = '';
  for (let i = 0; i < n; i++) {
    css += `#${prefix}-${i}:checked ~ .views .${prefix}-panel-${i}{display:block}`;
    css += `#${prefix}-${i}:checked ~ .views .${prefix}-item-${i}{--selected:1}`;
    css += `#${prefix}-${i}:focus-visible ~ .views .${prefix}-item-${i}{outline:2px solid var(--accent);outline-offset:3px}`;
  }
  return css;
}
