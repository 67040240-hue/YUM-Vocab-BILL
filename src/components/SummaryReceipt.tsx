import { Check, Copy, RotateCcw, BookOpenCheck, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { ReceiptItemRecord, SessionMode } from '../types';
import {
  CORRECT_DELTA,
  HINT_DELTA,
  INITIAL_HINTS,
  INITIAL_SCORE,
  WRONG_DELTA,
  formatReceiptText,
  getRankInfo,
} from '../utils/gameLogic';
import { ReceiptStamp } from './ReceiptStamp';

interface SummaryReceiptProps {
  receiptNo: string;
  dateLabel: string;
  score: number;
  hintsLeft: number;
  bestScore: number | null;
  records: ReceiptItemRecord[];
  mode: SessionMode;
  missedCount: number;
  onPlayAgain: (nextMode: SessionMode) => void;
}

export function SummaryReceipt({
  receiptNo,
  dateLabel,
  score,
  hintsLeft,
  bestScore,
  records,
  mode,
  missedCount,
  onPlayAgain,
}: SummaryReceiptProps) {
  const [copied, setCopied] = useState(false);
  const rank = getRankInfo(score);

  const totalWrong = records.reduce((sum, r) => sum + r.wrongAttempts, 0);
  const totalHints = records.reduce((sum, r) => sum + r.hintsUsed, 0);
  const correctBonus = records.length * CORRECT_DELTA;
  const wrongPenalty = totalWrong * WRONG_DELTA;
  const hintPenalty = totalHints * HINT_DELTA;
  const isNewBest = bestScore !== null && score >= bestScore;

  async function handleCopy() {
    const text = formatReceiptText({
      receiptNo,
      dateLabel,
      score,
      hintsLeft,
      records,
      mode,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  return (
    <div className="animate-paper-feed space-y-5">
      <div className="text-center">
        <p className="font-mono text-xs text-[#9a7c6e]">*** ORDER COMPLETE ***</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-[#3d281f]">
          สรุปยอดใบเสร็จรอบนี้
        </h2>
        <div
          className={`mt-3 inline-flex flex-col items-center rounded-lg border-2 px-5 py-2.5 ${rank.accentClass}`}
          style={{ transform: 'rotate(-1.5deg)' }}
        >
          <span className="font-mono text-xs font-bold tracking-wide">{rank.titleEn}</span>
          <span className="text-sm font-bold mt-0.5">{rank.titleTh}</span>
        </div>
        <p className="mt-3 text-sm text-[#6e5246]">{rank.note}</p>
      </div>

      {/* Itemized Score Breakdown */}
      <div className="receipt-dashed pt-4 font-mono text-xs sm:text-sm space-y-2 tabular-nums">
        <div className="flex items-center justify-between text-[#6e5246]">
          <span>START BALANCE</span>
          <span>{INITIAL_SCORE}</span>
        </div>
        <div className="flex items-center justify-between text-[#3b7a57]">
          <span>
            YUM! ({records.length} × +{CORRECT_DELTA})
          </span>
          <span>+{correctBonus}</span>
        </div>
        <div className="flex items-center justify-between text-[#a63d4c]">
          <span>
            OOPS ({totalWrong} × {WRONG_DELTA})
          </span>
          <span>{wrongPenalty === 0 ? '0' : wrongPenalty}</span>
        </div>
        <div className="flex items-center justify-between text-[#9e6115]">
          <span>
            PEEK ({totalHints} × {HINT_DELTA})
          </span>
          <span>{hintPenalty === 0 ? '0' : hintPenalty}</span>
        </div>
        <div className="flex items-center justify-between text-[#6e5246]">
          <span>HINTS REMAINING</span>
          <span>
            {hintsLeft}/{INITIAL_HINTS}
          </span>
        </div>
        <div className="receipt-dashed pt-3 flex items-baseline justify-between text-[#3d281f]">
          <span className="text-sm font-bold">NET TOTAL</span>
          <span className="text-3xl font-bold">{score}</span>
        </div>
        {bestScore !== null && (
          <div className="flex items-center justify-end gap-1.5 text-xs text-[#6e5246] pt-1">
            <Trophy className="h-3.5 w-3.5 text-[#b3711d]" aria-hidden="true" />
            <span>
              Best Score: {bestScore}
              {isNewBest ? ' · สถิติสูงสุด!' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Purchased Vocabulary Recap */}
      <div className="receipt-dashed pt-4">
        <p className="font-mono text-xs font-semibold text-[#6e5246] mb-3">
          รายการคำศัพท์ทั้ง {records.length} ข้อ
        </p>
        <ul className="space-y-2.5">
          {records.map((item) => (
            <li
              key={item.round}
              className="flex items-center justify-between gap-3 rounded-md bg-[#faf3e6]/70 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-xs text-[#9a7c6e] tabular-nums">
                    {String(item.round).padStart(2, '0')}
                  </span>
                  <span className="font-semibold text-sm text-[#3d281f]">
                    {item.entry.word}
                  </span>
                </div>
                <p className="text-xs text-[#6e5246] pl-6 truncate">
                  {item.entry.thaiTranslation}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.wrongAttempts > 0 && (
                  <span className="font-mono text-[11px] text-[#a63d4c] tabular-nums">
                    ผิด {item.wrongAttempts}
                  </span>
                )}
                {item.hintsUsed > 0 && (
                  <span className="font-mono text-[11px] text-[#9e6115] tabular-nums">
                    ใบ้ {item.hintsUsed}
                  </span>
                )}
                <ReceiptStamp
                  kind="YUM"
                  delta={item.netDelta}
                  rotate={item.round % 2 === 0 ? 3 : -3}
                  size="sm"
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Actions */}
      <div className="receipt-dashed pt-4 space-y-2.5">
        <button
          type="button"
          onClick={() => onPlayAgain('random')}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#3d281f] px-5 py-2.5 text-sm font-semibold text-[#fffdf7] transition-colors hover:bg-[#52372b] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Play Again · สุ่ม 10 คำใหม่</span>
        </button>

        {missedCount > 0 && (
          <button
            type="button"
            onClick={() => onPlayAgain('review')}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#d97785] bg-[#f9e4e4]/70 px-5 py-2 text-sm font-semibold text-[#a63d4c] transition-colors hover:bg-[#f9e4e4] cursor-pointer whitespace-nowrap"
          >
            <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ทบทวนคำที่เคยพลาด ({missedCount} คำ)</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#d4b9ab] bg-[#fffdf7] px-5 py-2 text-sm font-medium text-[#3d281f] transition-colors hover:bg-[#faf3e6] cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#3b7a57] shrink-0" aria-hidden="true" />
              <span className="text-[#3b7a57] font-semibold">คัดลอกใบเสร็จเรียบร้อยแล้ว!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copy Receipt · คัดลอกสรุปใบเสร็จ</span>
            </>
          )}
        </button>
      </div>

      {/* Cute barcode footer */}
      <div className="pt-2 text-center">
        <div
          className="mx-auto h-9 w-52 opacity-75"
          aria-hidden="true"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #3d281f 0 2px, transparent 2px 5px, #3d281f 5px 6px, transparent 6px 10px, #3d281f 10px 13px, transparent 13px 16px)',
          }}
        />
        <p className="mt-1.5 font-mono text-[11px] tracking-[0.18em] text-[#9a7c6e]">
          THANK YOU · GWC MART #10
        </p>
      </div>
    </div>
  );
}
