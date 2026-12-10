import rawWorldContent from '../../content/world.json';

export interface WorldMeta {
  name: string;
  role: string;
  tagline: string;
  location: string;
  email: string;
  availability: string;
}

export interface WorldStat {
  value: string;
  label: string;
}

export interface WorldLink {
  label: string;
  href: string;
}

export interface WorldHero {
  line1: string;
  line2: string;
  role: string;
  headline: string;
  sub: string;
  stats: WorldStat[];
  ctas: WorldLink[];
}

export type StationId = 'desk' | 'rack' | 'bench' | 'wall' | 'library' | 'door';

export interface StationItem {
  name: string;
  detail: string;
}

export interface StationScreen {
  id: string;
  title: string;
  lines: string[];
}

export interface StationTestimonial {
  name: string;
  text: string;
}

export interface WorldStation {
  id: StationId;
  index: string;
  label: string;
  anchor: string;
  title: string;
  kicker: string;
  body: string;
  items?: StationItem[];
  screens?: StationScreen[];
  stats?: WorldStat[];
  originLine?: string;
  certs?: string[];
  testimonials?: StationTestimonial[];
  links?: WorldLink[];
}

export interface WorldProject {
  title: string;
  year: string;
  category: string;
  tech: string[];
  blurb: string;
  liveUrl?: string;
  githubUrl?: string;
  featured?: boolean;
}

export interface WorldTimelineEntry {
  year: string;
  label: string;
  note: string;
}

export interface WorldContent {
  meta: WorldMeta;
  hero: WorldHero;
  stations: WorldStation[];
  projects: WorldProject[];
  timeline: WorldTimelineEntry[];
}

const VALID_STATION_IDS: ReadonlySet<string> = new Set<StationId>([
  'desk',
  'rack',
  'bench',
  'wall',
  'library',
  'door',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Invalid or missing string in world.json: ${field}`);
  }
  return value;
}

function asStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) {
    throw new Error(`Invalid string array in world.json: ${field}`);
  }
  return value;
}

function parseLink(value: unknown, field: string): WorldLink {
  if (!isRecord(value)) {
    throw new Error(`Invalid link object in world.json: ${field}`);
  }
  return {
    label: asString(value.label, `${field}.label`),
    href: asString(value.href, `${field}.href`),
  };
}

function parseStat(value: unknown, field: string): WorldStat {
  if (!isRecord(value)) {
    throw new Error(`Invalid stat object in world.json: ${field}`);
  }
  return {
    value: asString(value.value, `${field}.value`),
    label: asString(value.label, `${field}.label`),
  };
}

function parseMeta(value: unknown): WorldMeta {
  if (!isRecord(value)) {
    throw new Error('Invalid meta object in world.json');
  }
  return {
    name: asString(value.name, 'meta.name'),
    role: asString(value.role, 'meta.role'),
    tagline: asString(value.tagline, 'meta.tagline'),
    location: asString(value.location, 'meta.location'),
    email: asString(value.email, 'meta.email'),
    availability: asString(value.availability, 'meta.availability'),
  };
}

function parseHero(value: unknown): WorldHero {
  if (!isRecord(value)) {
    throw new Error('Invalid hero object in world.json');
  }
  if (!Array.isArray(value.stats)) {
    throw new Error('Invalid hero.stats in world.json');
  }
  if (!Array.isArray(value.ctas)) {
    throw new Error('Invalid hero.ctas in world.json');
  }

  return {
    line1: asString(value.line1, 'hero.line1'),
    line2: asString(value.line2, 'hero.line2'),
    role: asString(value.role, 'hero.role'),
    headline: asString(value.headline, 'hero.headline'),
    sub: asString(value.sub, 'hero.sub'),
    stats: value.stats.map((s, idx) => parseStat(s, `hero.stats[${idx}]`)),
    ctas: value.ctas.map((c, idx) => parseLink(c, `hero.ctas[${idx}]`)),
  };
}

function parseStations(value: unknown): WorldStation[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid stations array in world.json');
  }

  return value.map((entry, idx) => {
    if (!isRecord(entry)) {
      throw new Error(`Invalid stations[${idx}] in world.json`);
    }
    const id = asString(entry.id, `stations[${idx}].id`);
    if (!VALID_STATION_IDS.has(id)) {
      throw new Error(`Unknown station id "${id}" in world.json`);
    }

    const station: WorldStation = {
      id: id as StationId,
      index: asString(entry.index, `stations[${idx}].index`),
      label: asString(entry.label, `stations[${idx}].label`),
      anchor: asString(entry.anchor, `stations[${idx}].anchor`),
      title: asString(entry.title, `stations[${idx}].title`),
      kicker: asString(entry.kicker, `stations[${idx}].kicker`),
      body: asString(entry.body, `stations[${idx}].body`),
    };

    if (entry.items !== undefined) {
      if (!Array.isArray(entry.items)) {
        throw new Error(`Invalid stations[${idx}].items in world.json`);
      }
      station.items = entry.items.map((item, iIdx) => {
        if (!isRecord(item)) {
          throw new Error(`Invalid stations[${idx}].items[${iIdx}] in world.json`);
        }
        return {
          name: asString(item.name, `stations[${idx}].items[${iIdx}].name`),
          detail: asString(item.detail, `stations[${idx}].items[${iIdx}].detail`),
        };
      });
    }

    if (entry.screens !== undefined) {
      if (!Array.isArray(entry.screens)) {
        throw new Error(`Invalid stations[${idx}].screens in world.json`);
      }
      station.screens = entry.screens.map((scr, sIdx) => {
        if (!isRecord(scr)) {
          throw new Error(`Invalid stations[${idx}].screens[${sIdx}] in world.json`);
        }
        return {
          id: asString(scr.id, `stations[${idx}].screens[${sIdx}].id`),
          title: asString(scr.title, `stations[${idx}].screens[${sIdx}].title`),
          lines: asStringArray(scr.lines, `stations[${idx}].screens[${sIdx}].lines`),
        };
      });
    }

    if (entry.stats !== undefined) {
      if (!Array.isArray(entry.stats)) {
        throw new Error(`Invalid stations[${idx}].stats in world.json`);
      }
      station.stats = entry.stats.map((st, sIdx) =>
        parseStat(st, `stations[${idx}].stats[${sIdx}]`)
      );
    }

    if (entry.originLine !== undefined) {
      station.originLine = asString(entry.originLine, `stations[${idx}].originLine`);
    }

    if (entry.certs !== undefined) {
      station.certs = asStringArray(entry.certs, `stations[${idx}].certs`);
    }

    if (entry.testimonials !== undefined) {
      if (!Array.isArray(entry.testimonials)) {
        throw new Error(`Invalid stations[${idx}].testimonials in world.json`);
      }
      station.testimonials = entry.testimonials.map((t, tIdx) => {
        if (!isRecord(t)) {
          throw new Error(`Invalid stations[${idx}].testimonials[${tIdx}] in world.json`);
        }
        return {
          name: asString(t.name, `stations[${idx}].testimonials[${tIdx}].name`),
          text: asString(t.text, `stations[${idx}].testimonials[${tIdx}].text`),
        };
      });
    }

    if (entry.links !== undefined) {
      if (!Array.isArray(entry.links)) {
        throw new Error(`Invalid stations[${idx}].links in world.json`);
      }
      station.links = entry.links.map((l, lIdx) =>
        parseLink(l, `stations[${idx}].links[${lIdx}]`)
      );
    }

    return station;
  });
}

function parseProjects(value: unknown): WorldProject[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid projects array in world.json');
  }
  return value.map((p, idx) => {
    if (!isRecord(p)) {
      throw new Error(`Invalid projects[${idx}] in world.json`);
    }
    const proj: WorldProject = {
      title: asString(p.title, `projects[${idx}].title`),
      year: asString(p.year, `projects[${idx}].year`),
      category: asString(p.category, `projects[${idx}].category`),
      tech: asStringArray(p.tech, `projects[${idx}].tech`),
      blurb: asString(p.blurb, `projects[${idx}].blurb`),
    };
    if (typeof p.liveUrl === 'string') proj.liveUrl = p.liveUrl;
    if (typeof p.githubUrl === 'string') proj.githubUrl = p.githubUrl;
    if (typeof p.featured === 'boolean') proj.featured = p.featured;
    return proj;
  });
}

function parseTimeline(value: unknown): WorldTimelineEntry[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid timeline array in world.json');
  }
  return value.map((t, idx) => {
    if (!isRecord(t)) {
      throw new Error(`Invalid timeline[${idx}] in world.json`);
    }
    return {
      year: asString(t.year, `timeline[${idx}].year`),
      label: asString(t.label, `timeline[${idx}].label`),
      note: asString(t.note, `timeline[${idx}].note`),
    };
  });
}

function loadWorldContent(raw: unknown): WorldContent {
  if (!isRecord(raw)) {
    throw new Error('world.json root must be an object');
  }
  return {
    meta: parseMeta(raw.meta),
    hero: parseHero(raw.hero),
    stations: parseStations(raw.stations),
    projects: parseProjects(raw.projects),
    timeline: parseTimeline(raw.timeline),
  };
}

export const worldContent: WorldContent = loadWorldContent(rawWorldContent);
