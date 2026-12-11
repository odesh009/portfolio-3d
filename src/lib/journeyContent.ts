import journeyData from '../../content/journey.json';

export type JourneyRoomAccent = 'graphite' | 'copper' | 'green';

export interface JourneyRoomStat {
  value: string;
  label: string;
}

export interface JourneyRoom {
  id: string;
  index: string;
  year: string;
  title: string;
  subtitle: string;
  place: string;
  accent: JourneyRoomAccent;
  body: string[];
  stat: JourneyRoomStat;
  objects: string[];
  light: string;
  guide?: string;
}

export interface JourneyTrail {
  id: string;
  title: string;
  body: string;
}

export interface JourneyMeta {
  title: string;
  standfirst: string;
  note: string;
  instruction?: string;
  guideNote?: string;
  end: {
    title: string;
    body: string;
    href: string;
    label: string;
  };
}

export interface JourneyContent {
  meta: JourneyMeta;
  rooms: JourneyRoom[];
  trails: JourneyTrail[];
}

export const journeyContent = journeyData as JourneyContent;

export const ROOM_ACCENT_HEX: Record<JourneyRoomAccent, string> = {
  graphite: '#95A7C4',
  copper: '#C97A46',
  green: '#43D98B',
};
