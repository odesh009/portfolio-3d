import siteData from '../../content/site.json';

export interface SiteLink {
  label: string;
  href: string;
}

export interface HeroNumber {
  value: string;
  unit: string;
  label: string;
}

export interface NowStatus {
  key: string;
  value: string;
}

export interface ArcStage {
  label: string;
  detail: string;
}

export interface MetricItem {
  value: string;
  label: string;
  source: string;
}

export interface WorkItem {
  title: string;
  year: string;
  category: string;
  line: string;
  tech: string[];
  href: string;
}

export interface ProcessStep {
  index: string;
  title: string;
  body: string;
}

export interface StackGroup {
  name: string;
  items: string[];
}

export interface WritingItem {
  title: string;
  href: string;
  tag: string;
  date?: string;
}

export interface OffClockImage {
  src: string;
  caption: string;
}

export interface OffClockItem {
  id: string;
  index: string;
  title: string;
  body: string;
  detail: string;
  images: OffClockImage[];
  list: string[];
}

export interface RecommendationItem {
  name: string;
  role: string;
  text: string;
}

export interface SiteContent {
  meta: {
    name: string;
    role: string;
    location: string;
    email: string;
    links: SiteLink[];
  };
  hero: {
    eyebrow: string;
    headline: string;
    deck: string;
    primary: SiteLink;
    secondary: SiteLink;
    numbers: HeroNumber[];
  };
  now: {
    title: string;
    kicker: string;
    body: string;
    status: NowStatus[];
  };
  arc: {
    title: string;
    kicker: string;
    note: string;
    stages: ArcStage[];
    cta: SiteLink;
  };
  numbers: MetricItem[];
  work: {
    title: string;
    kicker: string;
    deck: string;
    cta: SiteLink;
    items: WorkItem[];
  };
  process: {
    title: string;
    kicker: string;
    steps: ProcessStep[];
  };
  stack: {
    title: string;
    kicker: string;
    groups: StackGroup[];
  };
  writing: {
    title: string;
    kicker: string;
    deck: string;
    cta: SiteLink;
    items: WritingItem[];
  };
  offClock: {
    title: string;
    kicker: string;
    body: string;
    items: OffClockItem[];
  };
  recommendations: {
    title: string;
    kicker: string;
    items: RecommendationItem[];
  };
  contact: {
    title: string;
    body: string;
    email: string;
    availability: string;
  };
}

export const siteContent = siteData as SiteContent;
