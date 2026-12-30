/**
 * schema.org data for the publications pages: the peer-reviewed articles as
 * ScholarlyArticle, in the order and the language of the page. Every value is one
 * that the page shows (from data/papers.bib). A value that is missing or malformed
 * is left out. In-press articles are held back as in the RSS feed.
 */
import type { CollectionEntry } from 'astro:content';
import type { Lang } from '@i18n/index';

type Paper = CollectionEntry<'papers'>['data'];

/** `Surname, Given` → `Given Surname`. A name without a comma stays as it is. */
function fullName(name: string): string {
  return name.split(',').map((part) => part.trim()).reverse().join(' ');
}

/** The authors with a usable name; undefined when there is none. */
function authorsLd(paper: Paper, self: object): object[] | undefined {
  const named = paper.authors.filter((a) => /\p{L}/u.test(a.name) && a.name !== 'others');
  return named.length
    ? named.map((a) => (a.isSelf ? self : { '@type': 'Person', name: fullName(a.name) }))
    : undefined;
}

/** The DOI as a URL, when the entry has a well-formed one. */
function doiUrl(paper: Paper): string | undefined {
  return paper.doi && /^10\.\d{4,9}\/\S+$/.test(paper.doi) ? `https://doi.org/${paper.doi}` : undefined;
}

/**
 * The year on the page. Left out for an article that came out online in an earlier
 * year: the page gives only the year of the volume.
 */
function publicationYear(paper: Paper): string | undefined {
  const plausible = paper.yearText === null && paper.year >= 1900 && paper.year <= new Date().getFullYear();
  return plausible && !paper.onlineFirst ? String(paper.year) : undefined;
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
    .filter((p) => p.pubtype === 'article' && p.peerReviewed && !/印刷中|in press/i.test(p.note ?? ''))
    .map((p) => ({
      '@type': 'ScholarlyArticle',
      '@id': doiUrl(p) ?? `${siteOrigin}/publications/#${p.key}`,
      name: lang === 'en' && p.language === 'ja' && p.titleEn ? p.titleEn : p.title,
      author: authorsLd(p, self),
      datePublished: publicationYear(p),
      isPartOf: publishedIn(p, lang),
      // Only a page range. A single number (`108470`) is an article number.
      pagination: /^\d+-+\d+$/.test(p.pages ?? '') ? p.pages?.replace(/-+/, '–') : undefined,
      inLanguage: p.language,
      url: doiUrl(p)
    }));
}
