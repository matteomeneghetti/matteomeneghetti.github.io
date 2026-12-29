import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getNotes } from '../lib/content';
import { SITE } from '../data/site';

export async function GET(context: APIContext) {
  const notes = (await getNotes()).filter((n) => !n.data.draft);
  return rss({
    title: `${SITE.title} · Notes`,
    description: 'Technical notes on embedded systems, real-time firmware, industrial protocols and robotics.',
    site: context.site!,
    items: notes.map((n) => ({
      title: n.data.title,
      description: n.data.description,
      pubDate: n.data.pubDate,
      categories: n.data.tags,
      link: `/notes/${n.id}/`,
    })),
  });
}
