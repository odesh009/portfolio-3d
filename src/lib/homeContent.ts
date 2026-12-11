import rawHomeContent from '../../content/sections/home.json';

export interface CtaLink {
  label: string;
  href: string;
}

export interface HeroReadout {
  key: string;
  value: string;
}

export interface HeroContent {
  name: string;
  role: string;
  headline: string;
  sub: string;
  primaryCta: CtaLink;
  secondaryCta: CtaLink;
  readouts: HeroReadout[];
}

export type HomeSectionId = 'signal' | 'systems' | 'cloud' | 'ground';

export interface SectionGroup {
  name: string;
  items: string[];
}

export interface SectionStat {
  value: string;
  label: string;
}

export interface HomeSection {
  id: HomeSectionId;
  index: string;
  label: string;
  title: string;
  kicker: string;
  body: string;
  groups?: SectionGroup[];
  points?: string[];
  stats?: SectionStat[];
  links?: CtaLink[];
}

export interface WorkTeaserContent {
  title: string;
  kicker: string;
  body: string;
  cta: CtaLink;
}

export interface AboutContent {
  title: string;
  body: string[];
  originLine: string;
  portrait: string;
}

export interface ContactContent {
  title: string;
  body: string;
  email: string;
  links: CtaLink[];
}

export interface HomeContent {
  hero: HeroContent;
  sections: HomeSection[];
  work: WorkTeaserContent;
  about: AboutContent;
  contact: ContactContent;
}

const VALID_SECTION_IDS: ReadonlySet<string> = new Set<HomeSectionId>([
  'signal',
  'systems',
  'cloud',
  'ground',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Invalid or missing string in home.json: ${field}`);
  }
  return value;
}

function asStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new Error(`Invalid string array in home.json: ${field}`);
  }
  return value;
}

function parseCtaLink(value: unknown, field: string): CtaLink {
  if (!isRecord(value)) {
    throw new Error(`Invalid link object in home.json: ${field}`);
  }
  return {
    label: asString(value.label, `${field}.label`),
    href: asString(value.href, `${field}.href`),
  };
}

function parseHero(value: unknown): HeroContent {
  if (!isRecord(value)) {
    throw new Error('Invalid hero object in home.json');
  }
  if (!Array.isArray(value.readouts)) {
    throw new Error('Invalid hero.readouts in home.json');
  }

  const readouts: HeroReadout[] = value.readouts.map((entry, idx) => {
    if (!isRecord(entry)) {
      throw new Error(`Invalid hero.readouts[${idx}] in home.json`);
    }
    return {
      key: asString(entry.key, `hero.readouts[${idx}].key`),
      value: asString(entry.value, `hero.readouts[${idx}].value`),
    };
  });

  return {
    name: asString(value.name, 'hero.name'),
    role: asString(value.role, 'hero.role'),
    headline: asString(value.headline, 'hero.headline'),
    sub: asString(value.sub, 'hero.sub'),
    primaryCta: parseCtaLink(value.primaryCta, 'hero.primaryCta'),
    secondaryCta: parseCtaLink(value.secondaryCta, 'hero.secondaryCta'),
    readouts,
  };
}

function parseSections(value: unknown): HomeSection[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid sections array in home.json');
  }

  return value.map((entry, idx) => {
    if (!isRecord(entry)) {
      throw new Error(`Invalid sections[${idx}] in home.json`);
    }
    const id = asString(entry.id, `sections[${idx}].id`);
    if (!VALID_SECTION_IDS.has(id)) {
      throw new Error(`Unknown section id "${id}" in home.json`);
    }

    const section: HomeSection = {
      id: id as HomeSectionId,
      index: asString(entry.index, `sections[${idx}].index`),
      label: asString(entry.label, `sections[${idx}].label`),
      title: asString(entry.title, `sections[${idx}].title`),
      kicker: asString(entry.kicker, `sections[${idx}].kicker`),
      body: asString(entry.body, `sections[${idx}].body`),
    };

    if (entry.groups !== undefined) {
      if (!Array.isArray(entry.groups)) {
        throw new Error(`Invalid sections[${idx}].groups in home.json`);
      }
      section.groups = entry.groups.map((g, gIdx) => {
        if (!isRecord(g)) {
          throw new Error(`Invalid sections[${idx}].groups[${gIdx}] in home.json`);
        }
        return {
          name: asString(g.name, `sections[${idx}].groups[${gIdx}].name`),
          items: asStringArray(g.items, `sections[${idx}].groups[${gIdx}].items`),
        };
      });
    }

    if (entry.points !== undefined) {
      section.points = asStringArray(entry.points, `sections[${idx}].points`);
    }

    if (entry.stats !== undefined) {
      if (!Array.isArray(entry.stats)) {
        throw new Error(`Invalid sections[${idx}].stats in home.json`);
      }
      section.stats = entry.stats.map((s, sIdx) => {
        if (!isRecord(s)) {
          throw new Error(`Invalid sections[${idx}].stats[${sIdx}] in home.json`);
        }
        return {
          value: asString(s.value, `sections[${idx}].stats[${sIdx}].value`),
          label: asString(s.label, `sections[${idx}].stats[${sIdx}].label`),
        };
      });
    }

    if (entry.links !== undefined) {
      if (!Array.isArray(entry.links)) {
        throw new Error(`Invalid sections[${idx}].links in home.json`);
      }
      section.links = entry.links.map((l, lIdx) =>
        parseCtaLink(l, `sections[${idx}].links[${lIdx}]`)
      );
    }

    return section;
  });
}

function parseWork(value: unknown): WorkTeaserContent {
  if (!isRecord(value)) {
    throw new Error('Invalid work object in home.json');
  }
  return {
    title: asString(value.title, 'work.title'),
    kicker: asString(value.kicker, 'work.kicker'),
    body: asString(value.body, 'work.body'),
    cta: parseCtaLink(value.cta, 'work.cta'),
  };
}

function parseAbout(value: unknown): AboutContent {
  if (!isRecord(value)) {
    throw new Error('Invalid about object in home.json');
  }
  return {
    title: asString(value.title, 'about.title'),
    body: asStringArray(value.body, 'about.body'),
    originLine: asString(value.originLine, 'about.originLine'),
    portrait: asString(value.portrait, 'about.portrait'),
  };
}

function parseContact(value: unknown): ContactContent {
  if (!isRecord(value)) {
    throw new Error('Invalid contact object in home.json');
  }
  if (!Array.isArray(value.links)) {
    throw new Error('Invalid contact.links in home.json');
  }
  return {
    title: asString(value.title, 'contact.title'),
    body: asString(value.body, 'contact.body'),
    email: asString(value.email, 'contact.email'),
    links: value.links.map((l, idx) => parseCtaLink(l, `contact.links[${idx}]`)),
  };
}

function loadHomeContent(raw: unknown): HomeContent {
  if (!isRecord(raw)) {
    throw new Error('home.json root must be an object');
  }
  return {
    hero: parseHero(raw.hero),
    sections: parseSections(raw.sections),
    work: parseWork(raw.work),
    about: parseAbout(raw.about),
    contact: parseContact(raw.contact),
  };
}

export const homeContent: HomeContent = loadHomeContent(rawHomeContent);
