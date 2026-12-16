export type Mode = 'review' | 'match';
export type Check = { label: string; weight: number; met: boolean };

export type Improvement = {
  label: string;
  advice?: string;
  quote?: string;
  replacement?: string;
  reason?: string;
};

export type CvSegment = { text: string; correction?: number };

export type KeywordMapStatus = 'matched' | 'partial' | 'missing';

export type KeywordMapItem = {
  jobKeyword: string;
  cvKeyword: string | null;
  status: KeywordMapStatus;
  note: string;
};

export type KeywordMapping = {
  source: 'ai';
  jobKeywords: string[];
  cvKeywords: string[];
  mappings: KeywordMapItem[];
};

export type Report = {
  roastToken?: string;
  extractionNotice?: string;
  score: number;
  summary: string;
  improvements: Improvement[];
  annotatedCv?: CvSegment[];
  aiFallback: boolean;
} & (
  | { source: 'rules' }
  | { source: 'hybrid'; rulesScore: number; aiScore: number }
) & (
  | { mode: 'review'; checks: Check[] }
  | { mode: 'match'; matched: string[]; missing: string[]; keywordMapping?: KeywordMapping }
);

export type RoastHeat = 'Pedas' | 'Menohok' | 'Bakar';

export type RoastPoint = {
  topic: string;
  roast: string;
};

export type RoastReport = {
  mode: Mode;
  source: 'ai' | 'rules';
  aiFallback: boolean;
  headline: string;
  heatLevel: RoastHeat;
  summary: string;
  points: RoastPoint[];
  closing: string;
};

export type RoastRequest = {
  token?: string;
  file: File;
  mode: Mode;
  job: string;
};

export type RoastState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: RoastReport }
  | { status: 'error'; message: string };
