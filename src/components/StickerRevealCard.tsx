import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META } from '../data/vocab';
import type { VocabEntry } from '../types';
import { ReceiptStamp } from './ReceiptStamp';

interface StickerRevealCardProps {
  entry: VocabEntry;
  isLastRound: boolean;
  onNext: () => void;
}

export function StickerRevealCard({ entry, isLastRound, onNext }: StickerRevealCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CATEGORY_META[entry.category];

  return (
    <div className="animate-sticker-reveal rounded-lg border-2 border-[#3b7a57]/35 bg-[#faf7f0] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium text-[#3b7a57]">
            ถูกต้องแล้ว! · Added to receipt
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#3d281f] tracking-tight">
              {entry.word}
            </h3>
            <span className="font-mono text-xs text-[#6e5246]">{entry.pos}</span>
          </div>
        </div>
        <ReceiptStamp kind="YUM" delta={10} rotate={5} animated />
      </div>

      <div className="mt-4 flex flex-col sm:flex-row items-center gap-4">
        <div
          className={`relative h-36 w-36 shrink-0 overflow-hidden rounded-xl border border-[#e3d3c6] ${meta.tint} flex items-center justify-center`}
        >
          {!imgFailed ? (
            <img
              src={meta.stickerSrc}
              alt={`สติกเกอร์ประกอบคำว่า ${entry.word} หมวด ${meta.labelTh}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover mix-blend-multiply"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 p-3 text-center text-[#6e5246]">
              <Sparkles className="h-7 w-7" aria-hidden="true" />
              <span className="font-mono text-xs">{meta.labelEn}</span>
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#9a7c6e]">
            คำแปลภาษาไทยทางการ
          </p>
          <p className="mt-1 text-xl font-bold text-[#3d281f] leading-snug">
            {entry.thaiTranslation}
          </p>
          <p className="mt-2 text-xs text-[#6e5246]">
            หมวดสติกเกอร์: {meta.labelTh} ({meta.labelEn})
          </p>
        </div>
      </div>

      <div className="mt-4 receipt-dashed pt-4">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#3d281f] px-5 py-2.5 text-sm font-semibold text-[#fffdf7] transition-colors hover:bg-[#52372b] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3d281f] cursor-pointer whitespace-nowrap"
        >
          <span>{isLastRound ? 'พิมพ์ใบเสร็จสรุปยอด' : 'ไปข้อถัดไป'}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
