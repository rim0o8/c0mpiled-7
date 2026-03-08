export interface Person {
  person_id: string;
  full_name: string;
  company: string | null;
  title: string | null;
  notes: string | null;
  created_at: string;
}

export interface Episode {
  episode_id: string;
  timestamp: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  raw_text: string;
  summary: string | null;
  created_at: string;
}

export interface Topic {
  topic_id: string;
  label: string;
}

export interface FollowUpAction {
  action_id: string;
  text: string;
  status: "pending" | "done";
  created_at: string;
}

export interface Organization {
  org_id: string;
  name: string;
}

export interface PersonWithLastEpisode extends Person {
  last_episode_date: string | null;
  episode_count: number;
}

export interface EpisodeWithPersons extends Episode {
  persons: Person[];
  topics: Topic[];
  follow_up: FollowUpAction | null;
}

export interface ExtractionResult {
  persons: Array<{ name: string; company?: string; title?: string }>;
  summary: string;
  topics: string[];
  interests: string[];
  nextAction: string;
}
