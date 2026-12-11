import journeyData from '../../content/journey.json';

export interface JourneyEvent {
  id: string;
  year: string;
  title: string;
  place: string;
  body: string;
  tag: string;
  milestone: boolean;
}

export interface JourneyTrail {
  id: string;
  title: string;
  body: string;
  from: string;
}

export interface JourneyMeta {
  title: string;
  standfirst: string;
  note: string;
  end: {
    title: string;
    body: string;
    href: string;
    label: string;
  };
}

export interface JourneyContent {
  meta: JourneyMeta;
  events: JourneyEvent[];
  trails: JourneyTrail[];
}

export const journeyContent = journeyData as JourneyContent;
