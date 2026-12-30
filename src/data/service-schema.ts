import type { Lang } from '@i18n/index';

export interface ServiceOffer {
  /** Name of the item this price is for. Needed when one service has several prices. */
  name?: string;
  price: string;
  /** True when the page gives the price as a lower limit (「〜」, "from", 「起」). */
  from?: boolean;
  description: string;
  /** Set only where the page states whether the item is open for applications. */
  availability?: 'InStock' | 'OutOfStock';
}

export interface ServiceDef {
  id: string;
  name: string;
  serviceType: string;
  /** Omit when the page has no description for the service. */
  description?: string;
  /** Set only where the languages differ from the page default. An empty list leaves the property out. */
  availableLanguage?: string[];
  /** Set only where the countries differ from the page default. */
  areaServed?: { '@type': string; name: string }[];
  offers: ServiceOffer[];
}

const inLanguage: Record<Lang, string> = { ja: 'ja-JP', en: 'en', zh: 'zh-CN' };

/** schema.org Service objects for a page. Values must match the text of the page. */
export function buildServiceLd(
  defs: ServiceDef[],
  opts: {
    lang: Lang;
    pageUrl: string;
    siteOrigin: string;
    areaServed: { '@type': string; name: string }[];
    availableLanguage: string[];
  }
) {
  const person = { '@id': `${opts.siteOrigin}/#person` };
  return defs.map((s) => ({
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${opts.pageUrl}#service-${s.id}`,
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    mainEntityOfPage: { '@type': 'WebPage', '@id': opts.pageUrl, inLanguage: inLanguage[opts.lang] },
    provider: person,
    // No list of countries when it is empty (requests come from many countries).
    ...((s.areaServed ?? opts.areaServed).length ? { areaServed: s.areaServed ?? opts.areaServed } : {}),
    ...((s.availableLanguage ?? opts.availableLanguage).length
      ? {
          availableChannel: {
            '@type': 'ServiceChannel',
            availableLanguage: s.availableLanguage ?? opts.availableLanguage
          }
        }
      : {}),
    offers: s.offers.map((o) => ({
      '@type': 'Offer',
      ...(o.name ? { name: o.name } : {}),
      ...(o.from
        ? { priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'JPY', minPrice: o.price } }
        : { priceCurrency: 'JPY', price: o.price }),
      description: o.description,
      ...(o.availability ? { availability: `https://schema.org/${o.availability}` } : {}),
      url: opts.pageUrl,
      seller: person
    }))
  }));
}
