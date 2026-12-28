export interface GuideSection {
  heading: string;
  paragraphs: string[];
  mapLink?: { label: string; href: string };
}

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
    | 'bike-shops'
    | 'mural-trail'
    | 'destination';
  unitLabel?: string;
  hideTable?: boolean;
  destination?: {
    name: string;
    coordinates: [number, number];
    radiusMeters: number;
    maxResults?: number;
  };
  tableTitle?: string;
  tableSubtitle?: string;
  introSections?: GuideSection[];
  sections: GuideSection[];
  faqs: Array<{ question: string; answer: string }>;
  relatedSlugs?: string[];
}

export const GUIDES: GuideDefinition[];
export const GUIDE_BY_SLUG: Record<string, GuideDefinition | undefined>;
