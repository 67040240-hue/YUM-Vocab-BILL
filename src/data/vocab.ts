import type { VocabCategory, VocabEntry } from '../types';
import { VOCAB_PART_1 } from './vocabPart1';
import { VOCAB_PART_2 } from './vocabPart2';

// Combined, deduplicated by lowercase word just in case
const seen = new Set<string>();
export const VOCAB_BANK: VocabEntry[] = [...VOCAB_PART_1, ...VOCAB_PART_2].filter((entry) => {
  const key = entry.word.trim().toLowerCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

export const CATEGORY_META: Record<
  VocabCategory,
  { labelEn: string; labelTh: string; stickerSrc: string; tint: string }
> = {
  actions: {
    labelEn: 'Daily Actions',
    labelTh: 'การกระทำประจำวัน',
    stickerSrc: '/src/assets/images/sticker_actions_1798193607833.jpg',
    tint: 'bg-[#fdf2d6]',
  },
  food_home: {
    labelEn: 'Cafe & Home',
    labelTh: 'ของกิน & บ้าน',
    stickerSrc: '/src/assets/images/sticker_food_home_1798193606929.jpg',
    tint: 'bg-[#f9e4e4]',
  },
  people_feelings: {
    labelEn: 'People & Mood',
    labelTh: 'ผู้คน & ความรู้สึก',
    stickerSrc: '/src/assets/images/sticker_people_feelings_1798193608278.jpg',
    tint: 'bg-[#fceae6]',
  },
  world_travel: {
    labelEn: 'World & Places',
    labelTh: 'โลก & การเดินทาง',
    stickerSrc: '/src/assets/images/sticker_world_travel_1798193608648.jpg',
    tint: 'bg-[#e8f1f8]',
  },
  mind_study: {
    labelEn: 'Mind & Study',
    labelTh: 'ความคิด & การเรียน',
    stickerSrc: '/src/assets/images/sticker_mind_study_1798193610632.jpg',
    tint: 'bg-[#e6f2ea]',
  },
};
