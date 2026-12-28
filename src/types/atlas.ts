export type AtlasPage =
  | 'home'
  | 'discover'
  | 'chat'
  | 'organizations'
  | 'opportunities'
  | 'collaborate'
  | 'events'
  | 'network'
  | 'profile';

export type PatternState =
  | 'constellation'
  | 'orbital'
  | 'satellite'
  | 'rocket'
  | 'network'
  | 'india';

export interface PatternMeta {
  id: Exclude<PatternState, 'india'>;
  code: string;
  label: string;
  caption: string;
}

export const PATTERN_STATES: PatternMeta[] = [
  {
    id: 'constellation',
    code: 'A',
    label: 'Constellation',
    caption: 'Procedural star field and interconnected celestial nodes',
  },
  {
    id: 'orbital',
    code: 'B',
    label: 'Orbital System',
    caption: 'Inclined rings, trajectories, and planetary geometry',
  },
  {
    id: 'satellite',
    code: 'C',
    label: 'Satellite',
    caption: 'Symmetric bus, solar arrays, and parabolic aperture',
  },
  {
    id: 'rocket',
    code: 'D',
    label: 'Rocket Geometry',
    caption: 'Launch vehicle profile, fairing taper, and fin matrix',
  },
  {
    id: 'network',
    code: 'E',
    label: 'Aerospace Network',
    caption: 'Connected ecosystem hubs across orbital and ground layers',
  },
];

export type OrganizationCategory =
  | 'All'
  | 'Launch Systems'
  | 'Propulsion'
  | 'Satellites'
  | 'Avionics'
  | 'Research'
  | 'Manufacturing'
  | 'Academia';

export interface RegisteredOrganization {
  id: string;
  ownerId?: string;
  name: string;
  category: Exclude<OrganizationCategory, 'All'>;
  city: string;
  state: string;
  lat: number;
  lon: number;
  website?: string;
  summary: string;
  createdAt: string;
}

export interface OpportunityEntry {
  id: string;
  ownerId?: string;
  title: string;
  organization: string;
  type: 'Role' | 'Fellowship' | 'Grant' | 'Tender' | 'Research';
  location: string;
  deadline: string;
  summary: string;
  createdAt: string;
}

export interface CollaborationEntry {
  id: string;
  ownerId?: string;
  title: string;
  initiator: string;
  domain: string;
  format: 'Working Group' | 'Mission Proposal' | 'Joint Research' | 'Hardware Review';
  summary: string;
  createdAt: string;
}

export interface EventEntry {
  id: string;
  ownerId?: string;
  title: string;
  organizer: string;
  date: string;
  location: string;
  format: 'In-Person' | 'Online' | 'Hybrid';
  summary: string;
  createdAt: string;
}

export interface MemberProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  organization: string;
  focusArea: string;
  location: string;
  joinedAt: string;
}

export interface SignInPayload {
  name: string;
  email: string;
  role: string;
  organization: string;
  focusArea: string;
  location: string;
}

export type ChatTopic =
  | 'General'
  | 'Launch'
  | 'Propulsion'
  | 'Satellites'
  | 'Avionics'
  | 'Policy'
  | 'Opportunities';

export const CHAT_TOPICS: ChatTopic[] = [
  'General',
  'Launch',
  'Propulsion',
  'Satellites',
  'Avionics',
  'Policy',
  'Opportunities',
];

export interface ChatPost {
  id: string;
  parentId: string | null;
  authorId: string;
  ownerId?: string;
  authorName: string;
  handle: string;
  topic: ChatTopic;
  content: string;
  createdAt: string;
  likesCount?: number;
  repostsCount?: number;
  likedBy: string[];
  repostedBy: string[];
}
