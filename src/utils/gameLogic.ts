import type { ReceiptItemRecord, SavedStats, SessionMode, VocabEntry } from '../types';

export const INITIAL_SCORE = 100;
export const CORRECT_DELTA = 10;
export const WRONG_DELTA = -2;
export const HINT_DELTA = -1;
export const INITIAL_HINTS = 3;
export const SESSION_SIZE = 10;

const STORAGE_KEY = 'gwc_mart_10_stats_v1';

export function isLetter(ch: string): boolean {
  return /^[A-Za-z]$/.test(ch);
}

/**
 * Rule from GWC mission:
 * - Short word (<= 5 letters): show 2 hint letters (2-letter words show 1 so it stays playable)
 * - Long word (> 5 letters): show 3 hint letters (e.g. ANSWER -> A N _ _ _ R)
 */
export function getInitialRevealedIndices(word: string): number[] {
  const letterIndices: number[] = [];
  for (let i = 0; i < word.length; i += 1) {
    if (isLetter(word[i])) letterIndices.push(i);
  }

  const count = letterIndices.length;
  if (count <= 1) return letterIndices;
  if (count === 2) return [letterIndices[0]];
  if (count <= 5) {
    return [letterIndices[0], letterIndices[count - 1]];
  }
  // > 5 letters: first, second, and last letter (matches ANSWER -> A N _ _ _ R)
  return [letterIndices[0], letterIndices[1], letterIndices[count - 1]];
}

/**
 * Unveil the next hidden alphabetic letter from left to right.
 */
export function getNextUnveilIndex(word: string, revealed: number[]): number | null {
  const set = new Set(revealed);
  for (let i = 0; i < word.length; i += 1) {
    if (isLetter(word[i]) && !set.has(i)) {
      return i;
    }
  }
  return null;
}

export function normalizeGuess(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^a-z-]/g, '');
}

export function isCorrectGuess(guess: string, targetWord: string): boolean {
  const g = normalizeGuess(guess);
  const t = normalizeGuess(targetWord);
  if (!g) return false;
  // Also allow guessing X-ray without typing the hyphen (xray)
  return g === t || g.replace(/-/g, '') === t.replace(/-/g, '');
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickSessionWords(
  allWords: VocabEntry[],
  mode: SessionMode,
  missedWordNames: string[],
  count = SESSION_SIZE,
): VocabEntry[] {
  if (mode === 'review' && missedWordNames.length > 0) {
    const missedSet = new Set(missedWordNames.map((w) => w.toLowerCase()));
    const missedEntries = shuffleArray(
      allWords.filter((item) => missedSet.has(item.word.toLowerCase())),
    );
    if (missedEntries.length >= count) {
      return missedEntries.slice(0, count);
    }
    const chosenSet = new Set(missedEntries.map((item) => item.word.toLowerCase()));
    const fillers = shuffleArray(
      allWords.filter((item) => !chosenSet.has(item.word.toLowerCase())),
    );
    return [...missedEntries, ...fillers.slice(0, count - missedEntries.length)];
  }
  return shuffleArray(allWords).slice(0, count);
}

export interface RankInfo {
  titleEn: string;
  titleTh: string;
  note: string;
  accentClass: string;
}

export function getRankInfo(score: number): RankInfo {
  if (score >= 180) {
    return {
      titleEn: 'VIP Head Barista',
      titleTh: 'ปรมาจารย์บาริสต้าคำศัพท์',
      note: 'จำศัพท์แม่นระดับตัวท็อป เสิร์ฟความเป๊ะครบทุกแก้ว!',
      accentClass: 'text-[#3b7a57] border-[#3b7a57] bg-[#e6f2ea]',
    };
  }
  if (score >= 150) {
    return {
      titleEn: 'Golden Member',
      titleTh: 'สมาชิกทองคำประจำร้าน',
      note: 'คะแนนปังสุดๆ เตรียมรับสติกเกอร์ดาวทองกลับบ้านได้เลย',
      accentClass: 'text-[#b3711d] border-[#b3711d] bg-[#fdf2d6]',
    };
  }
  if (score >= 100) {
    return {
      titleEn: 'Regular Customer',
      titleTh: 'ลูกค้าประจำสมองไว',
      note: 'ผ่านมาตรฐานสวยงาม รอบหน้ามาสะสมแต้มเพิ่มกันนะ',
      accentClass: 'text-[#3d281f] border-[#8c6b5a] bg-[#faf3e6]',
    };
  }
  return {
    titleEn: 'Fresh Apprentice',
    titleTh: 'น้องใหม่ร้านคำศัพท์',
    note: 'ฝึกอีกนิดเดี๋ยวก็จำได้ ลองกดทบทวนคำที่พลาดดูสิ!',
    accentClass: 'text-[#a63d4c] border-[#d97785] bg-[#f9e4e4]',
  };
}

export function formatReceiptText(params: {
  receiptNo: string;
  dateLabel: string;
  score: number;
  hintsLeft: number;
  records: ReceiptItemRecord[];
  mode: SessionMode;
}): string {
  const { receiptNo, dateLabel, score, hintsLeft, records, mode } = params;
  const rank = getRankInfo(score);
  const totalWrong = records.reduce((acc, r) => acc + r.wrongAttempts, 0);
  const totalHints = records.reduce((acc, r) => acc + r.hintsUsed, 0);

  const lines = [
    '==============================',
    '        GWC MART #10          ',
    '     Receipt Vocab Cafe       ',
    '------------------------------',
    `Bill No : ${receiptNo}`,
    `Date    : ${dateLabel}`,
    `Mode    : ${mode === 'review' ? 'REVIEW MISSED' : 'RANDOM 10'}`,
    '------------------------------',
    ...records.map((r) => {
      const idx = String(r.round).padStart(2, '0');
      const sign = r.netDelta >= 0 ? `+${r.netDelta}` : `${r.netDelta}`;
      return `${idx}. ${r.entry.word.padEnd(13, ' ')} ${sign.padStart(4, ' ')} (${r.entry.thaiTranslation})`;
    }),
    '------------------------------',
    `START SCORE         :      ${INITIAL_SCORE}`,
    `YUM! (+10 x ${records.length})     :     +${records.length * CORRECT_DELTA}`,
    `OOPS (-2 x ${totalWrong})       :      ${totalWrong * WRONG_DELTA}`,
    `PEEK (-1 x ${totalHints})       :      ${totalHints * HINT_DELTA}`,
    `HINTS LEFT          :       ${hintsLeft}/3`,
    '------------------------------',
    `NET TOTAL           :      ${score}`,
    `RANK: ${rank.titleEn}`,
    `      ${rank.titleTh}`,
    '==============================',
    '   Thank you for learning!    ',
  ];

  return lines.join('\n');
}

export function loadStats(): SavedStats {
  const fallback: SavedStats = {
    bestScore: null,
    gamesPlayed: 0,
    missedWords: [],
    soundEnabled: true,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : null,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      missedWords: Array.isArray(parsed.missedWords)
        ? parsed.missedWords.filter((w): w is string => typeof w === 'string')
        : [],
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return fallback;
  }
}

export function saveStats(stats: SavedStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function makeReceiptNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#${num}`;
}

export function formatThaiDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}
