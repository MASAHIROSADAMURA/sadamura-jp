/**
 * schema.org data for the publications pages: the peer-reviewed articles as
 * ScholarlyArticle, in the order and the language of the page. Every value comes
 * from the entry itself (data/papers.bib); what an entry does not hold is left
 * out. In-press articles have no publication date yet, so they are held back as
 * in the RSS feed.
 */
import type { CollectionEntry } from 'astro:content';
import type { Lang } from '@i18n/index';

type Paper = CollectionEntry<'papers'>['data'];

/** `Surname, Given` → `Given Surname`. A name without a comma stays as it is. */
function fullName(name: string): string {
  return name.split(',').map((part) => part.trim()).reverse().join(' ');
}

/** `2025`, `2025-03` or `2025-03-27`, as far as the entry goes. */
function publicationDate(paper: Paper): string {
  const parts = [String(paper.year)];
  if (paper.monthNum) {
    parts.push(String(paper.monthNum).padStart(2, '0'));
    if (paper.day) parts.push(paper.day.padStart(2, '0'));
  }
  return parts.join('-');
}

/** The journal, wrapped in the volume and the issue when the entry has them. */
function publishedIn(paper: Paper, lang: Lang): object {
  let part: object = {
    // A paper in conference proceedings is not in a periodical.
    '@type': paper.type === 'article' ? 'Periodical' : 'CreativeWork',
    name: lang === 'en' && paper.venueEn ? paper.venueEn : paper.venue
  };
  if (paper.volume) part = { '@type': 'PublicationVolume', volumeNumber: paper.volume, isPartOf: part };
  if (paper.number) part = { '@type': 'PublicationIssue', issueNumber: paper.number, isPartOf: part };
  return part;
}

/** `self` is the reference to the site owner's Person. */
export function peerReviewedArticlesLd(papers: Paper[], lang: Lang, siteOrigin: string, self: object) {
  return papers
    .filter((p) => p.peerReviewed && !/印刷中|in press/i.test(p.note ?? ''))
    .map((p) => ({
      '@type': 'ScholarlyArticle',
      '@id': p.doi ? `https://doi.org/${p.doi}` : `${siteOrigin}/publications/#${p.key}`,
      name: lang === 'en' && p.language === 'ja' && p.titleEn ? p.titleEn : p.title,
      author: p.authors.map((a) => (a.isSelf ? self : { '@type': 'Person', name: fullName(a.name) })),
      datePublished: publicationDate(p),
      isPartOf: publishedIn(p, lang),
      ...(p.pages ? { pagination: p.pages.replace(/--+/g, '–') } : {}),
      inLanguage: p.language,
      ...(p.doi ? { url: `https://doi.org/${p.doi}` } : {})
    }));
}
