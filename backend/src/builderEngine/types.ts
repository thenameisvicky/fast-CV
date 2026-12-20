export interface Bullet {
  id: string;
  from?: string;
  text: string;
  flags?: string[];
  reverted?: boolean;
}

export interface ResumeContent {
  name: string;
  contacts?: { label: string; url?: string | null }[];
  summary?: {
    id: string;
    text: string;
    sectionTitle?: string;
    flags?: string[];
    reverted?: boolean;
  } | null;
  experience?: {
    id: string;
    org: string;
    role: string;
    dates: string;
    location: string;
    bullets: Bullet[];
  }[];
  projects?: { id: string; name: string; stack: string; bullets: Bullet[] }[];
  skills?: { id: string; label: string; items: string[] }[];
  education?: { id: string; school: string; degree: string; dates: string; location: string }[];
  /** Section headings as the user's own resume names them. */
  experienceTitle?: string;
  projectsTitle?: string;
  skillsTitle?: string;
  educationTitle?: string;
  [extra: string]: unknown;
}

export interface Issue {
  level?: 'reject' | 'flag';
  kind: string;
  detail: string;
  source?: string;
  tokens?: string[];
}

export interface Finding {
  id: string;
  text: string;
  issues: Issue[];
  restored?: string | null;
}

export interface Verification {
  rejected: Finding[];
  flagged: Finding[];
  checked: number;
}

/** One step of the one-page fit: word spacing and line height, in points. */
export interface FitStep {
  ws: number;
  lh: number;
}

export interface PreviewParts {
  css: string;
  body: string;
  ladder: FitStep[];
  availPt: number;
  metrics: Record<string, number>;
}
