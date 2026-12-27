export interface GuideDefinition {
  slug: string;
  category: 'routes-network' | 'leisure-destinations';
  eyebrow: string;
  title: string;
  shortTitle: string;
  metaTitle: string;
  metaDescription: string;
  lead: string;
  mapCta: {
    label: string;
    href: string;
  };
  dataKind:
    | 'cycle-networks'
    | 'city-ways'
    | 'sustrans-ncn'
    | 'gritted-cycleways'
    | 'bike-hangars'
    | 'rail-subway'
    | 'repair-stands'
    | 'mural-trail'
    | 'destination';
  unitLabel: string;
  destination?: {
    name: string;
    coordinates: [number, number];
    radiusMeters: number;
    maxResults?: number;
  };
  tableTitle: string;
  tableSubtitle: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    mapLink?: { label: string; href: string };
  }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedSlugs?: string[];
}

export const GUIDES: GuideDefinition[];
export const GUIDE_BY_SLUG: Record<string, GuideDefinition | undefined>;
