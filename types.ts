export interface TranscriptLine {
  text: string;
  stress: number; // 0 to 1
  timestamp: number;
  sentiment?: 'Positive' | 'Negative' | 'Neutral';
  tone?: string;
  keywords?: string[];
}

export interface Case {
  id: string;
  title: string;
  summary: string;
  similarity: number; // 0 to 1
  decision: string;
}