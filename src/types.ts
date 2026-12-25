export type VocabCategory =
  | 'actions'
  | 'food_home'
  | 'people_feelings'
  | 'world_travel'
  | 'mind_study';

export interface VocabEntry {
  word: string;
  thaiTranslation: string;
  defEn: string;
  defTh: string;
  category: VocabCategory;
  pos: string;
}

export type StampKind = 'YUM' | 'OOPS' | 'PEEK';

export interface StampEvent {
  id: string;
  kind: StampKind;
  delta: number;
  label: string;
  detail?: string;
}

export interface ReceiptItemRecord {
  round: number;
  entry: VocabEntry;
  wrongAttempts: number;
  hintsUsed: number;
  netDelta: number;
  solved: boolean;
  stamps: StampEvent[];
}

export type GamePhase = 'TITLE' | 'PLAYING' | 'SUMMARY';

export type SessionMode = 'random' | 'review';

export interface SavedStats {
  bestScore: number | null;
  gamesPlayed: number;
  missedWords: string[];
  soundEnabled: boolean;
}
