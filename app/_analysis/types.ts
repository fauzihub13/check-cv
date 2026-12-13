export type Mode = 'review' | 'match';
export type Check = { label: string; weight: number; met: boolean };

export type Report = {
  score: number;
  summary: string;
  improvements: { label: string; advice: string }[];
  aiFallback: boolean;
} & (
  | { source: 'rules' }
  | { source: 'hybrid'; rulesScore: number; aiScore: number }
) & (
  | { mode: 'review'; checks: Check[] }
  | { mode: 'match'; matched: string[]; missing: string[] }
);
