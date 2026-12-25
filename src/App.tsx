import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Eye,
  Play,
  RotateCcw,
  Store,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { VOCAB_BANK } from './data/vocab';
import type {
  GamePhase,
  ReceiptItemRecord,
  SavedStats,
  SessionMode,
  StampEvent,
  VocabEntry,
} from './types';
import {
  CORRECT_DELTA,
  HINT_DELTA,
  INITIAL_HINTS,
  INITIAL_SCORE,
  SESSION_SIZE,
  WRONG_DELTA,
  formatThaiDate,
  getInitialRevealedIndices,
  getNextUnveilIndex,
  isCorrectGuess,
  loadStats,
  makeReceiptNumber,
  pickSessionWords,
  saveStats,
} from './utils/gameLogic';
import { playSound } from './utils/sound';
import { ReceiptStamp } from './components/ReceiptStamp';
import { StickerRevealCard } from './components/StickerRevealCard';
import { SummaryReceipt } from './components/SummaryReceipt';
import { WordSlots } from './components/WordSlots';

function makeStampId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [mode, setMode] = useState<SessionMode>('random');
  const [sessionWords, setSessionWords] = useState<VocabEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(INITIAL_SCORE);
  const [hintsLeft, setHintsLeft] = useState(INITIAL_HINTS);
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [newlyRevealedIndex, setNewlyRevealedIndex] = useState<number | null>(null);
  const [guess, setGuess] = useState('');
  const [currentStamps, setCurrentStamps] = useState<StampEvent[]>([]);
  const [currentWrongAttempts, setCurrentWrongAttempts] = useState(0);
  const [currentHintsUsed, setCurrentHintsUsed] = useState(0);
  const [currentSolved, setCurrentSolved] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shakeInput, setShakeInput] = useState(false);
  const [completedRecords, setCompletedRecords] = useState<ReceiptItemRecord[]>([]);
  const [receiptNo, setReceiptNo] = useState(() => makeReceiptNumber());
  const [dateLabel, setDateLabel] = useState(() => formatThaiDate(new Date()));
  const [stats, setStats] = useState<SavedStats>(() => loadStats());

  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeCardRef = useRef<HTMLDivElement | null>(null);

  const currentEntry = sessionWords[currentIndex] ?? null;

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  useEffect(() => {
    if (phase === 'PLAYING' && !currentSolved) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, currentSolved]);

  function startSession(nextMode: SessionMode) {
    const words = pickSessionWords(VOCAB_BANK, nextMode, stats.missedWords, SESSION_SIZE);
    const first = words[0];
    setMode(nextMode);
    setSessionWords(words);
    setCurrentIndex(0);
    setScore(INITIAL_SCORE);
    setHintsLeft(INITIAL_HINTS);
    setRevealedIndices(first ? getInitialRevealedIndices(first.word) : []);
    setNewlyRevealedIndex(null);
    setGuess('');
    setCurrentStamps([]);
    setCurrentWrongAttempts(0);
    setCurrentHintsUsed(0);
    setCurrentSolved(false);
    setFeedback(null);
    setCompletedRecords([]);
    setReceiptNo(makeReceiptNumber());
    setDateLabel(formatThaiDate(new Date()));
    setPhase('PLAYING');
    playSound('next', stats.soundEnabled);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGuessSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentEntry || currentSolved) return;

    const trimmed = guess.trim();
    if (!trimmed) {
      setFeedback('พิมพ์คำตอบภาษาอังกฤษก่อนกดส่งนะ');
      triggerShake();
      return;
    }

    if (isCorrectGuess(trimmed, currentEntry.word)) {
      const stamp: StampEvent = {
        id: makeStampId(),
        kind: 'YUM',
        delta: CORRECT_DELTA,
        label: 'YUM!',
      };
      setScore((prev) => prev + CORRECT_DELTA);
      setCurrentStamps((prev) => [...prev, stamp]);
      setCurrentSolved(true);
      setFeedback(null);
      setNewlyRevealedIndex(null);
      playSound('correct', stats.soundEnabled);

      // If player nailed it on first try and it was previously in missedWords, clear it
      if (currentWrongAttempts === 0) {
        setStats((prev) => ({
          ...prev,
          missedWords: prev.missedWords.filter(
            (w) => w.toLowerCase() !== currentEntry.word.toLowerCase(),
          ),
        }));
      }
    } else {
      const stamp: StampEvent = {
        id: makeStampId(),
        kind: 'OOPS',
        delta: WRONG_DELTA,
        label: 'OOPS',
        detail: trimmed,
      };
      setScore((prev) => prev + WRONG_DELTA);
      setCurrentWrongAttempts((prev) => prev + 1);
      setCurrentStamps((prev) => [...prev, stamp]);
      setFeedback(
        `ยังไม่ใช่นะ "${trimmed}" (−2 คะแนน) ลองอ่านคำใบ้และนับจำนวนช่องอีกที!`,
      );
      setGuess('');
      triggerShake();
      playSound('wrong', stats.soundEnabled);

      setStats((prev) => {
        const lower = currentEntry.word.toLowerCase();
        const exists = prev.missedWords.some((w) => w.toLowerCase() === lower);
        if (exists) return prev;
        return {
          ...prev,
          missedWords: [currentEntry.word, ...prev.missedWords].slice(0, 40),
        };
      });
    }
  }

  function triggerShake() {
    setShakeInput(false);
    window.requestAnimationFrame(() => {
      setShakeInput(true);
      window.setTimeout(() => setShakeInput(false), 280);
    });
  }

  function handleUnveilHint() {
    if (!currentEntry || currentSolved || hintsLeft <= 0) return;

    const nextIdx = getNextUnveilIndex(currentEntry.word, revealedIndices);
    if (nextIdx === null) {
      setFeedback('ตัวอักษรเปิดครบทุกช่องแล้ว พิมพ์คำตอบได้เลย!');
      return;
    }

    const revealedChar = currentEntry.word[nextIdx].toUpperCase();
    const stamp: StampEvent = {
      id: makeStampId(),
      kind: 'PEEK',
      delta: HINT_DELTA,
      label: 'PEEK',
      detail: revealedChar,
    };

    setRevealedIndices((prev) => [...prev, nextIdx]);
    setNewlyRevealedIndex(nextIdx);
    setHintsLeft((prev) => Math.max(0, prev - 1));
    setScore((prev) => prev + HINT_DELTA);
    setCurrentHintsUsed((prev) => prev + 1);
    setCurrentStamps((prev) => [...prev, stamp]);
    setFeedback(`เปิดตัวอักษรใบ้ "${revealedChar}" ให้แล้ว (−1 คะแนน)`);
    playSound('hint', stats.soundEnabled);
    inputRef.current?.focus();
  }

  function handleNextRound() {
    if (!currentEntry) return;

    const netDelta =
      CORRECT_DELTA + currentWrongAttempts * WRONG_DELTA + currentHintsUsed * HINT_DELTA;
    const record: ReceiptItemRecord = {
      round: currentIndex + 1,
      entry: currentEntry,
      wrongAttempts: currentWrongAttempts,
      hintsUsed: currentHintsUsed,
      netDelta,
      solved: true,
      stamps: currentStamps,
    };

    const nextRecords = [...completedRecords, record];
    setCompletedRecords(nextRecords);

    if (currentIndex + 1 >= sessionWords.length) {
      setPhase('SUMMARY');
      setStats((prev) => ({
        ...prev,
        gamesPlayed: prev.gamesPlayed + 1,
        bestScore: prev.bestScore === null ? score : Math.max(prev.bestScore, score),
      }));
      playSound('finish', stats.soundEnabled);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextIndex = currentIndex + 1;
    const nextEntry = sessionWords[nextIndex];
    setCurrentIndex(nextIndex);
    setRevealedIndices(getInitialRevealedIndices(nextEntry.word));
    setNewlyRevealedIndex(null);
    setGuess('');
    setCurrentStamps([]);
    setCurrentWrongAttempts(0);
    setCurrentHintsUsed(0);
    setCurrentSolved(false);
    setFeedback(null);
    playSound('next', stats.soundEnabled);

    window.setTimeout(() => {
      activeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  function toggleSound() {
    setStats((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }

  const nextBlankAvailable = currentEntry
    ? getNextUnveilIndex(currentEntry.word, revealedIndices) !== null
    : false;

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10 flex items-start justify-center">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-6 lg:gap-8 items-start">
        {/* Main Thermal Receipt Column */}
        <main className="w-full max-w-[540px] mx-auto">
          <div className="receipt-edge-top" aria-hidden="true" />
          <div className="receipt-paper px-5 sm:px-7 py-6 space-y-5">
            {/* Store Receipt Header */}
            <header className="text-center space-y-2">
              <div className="flex items-center justify-between gap-2 text-[#9a7c6e]">
                <span className="font-mono text-[11px] tabular-nums">
                  {receiptNo}
                </span>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={stats.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6e5246] transition-colors hover:bg-[#faf3e6] cursor-pointer"
                >
                  {stats.soundEnabled ? (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 text-[#3d281f]">
                <Store className="h-5 w-5 text-[#a63d4c] shrink-0" aria-hidden="true" />
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  GWC MART #10
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-[#6e5246]">
                The Gemini Word Challenge · Receipt Vocab
              </p>
              <p className="font-mono text-[11px] text-[#9a7c6e] tabular-nums">
                {dateLabel} · {VOCAB_BANK.length} คำในคลัง
              </p>
            </header>

            {/* Live HUD Strip during active play */}
            {phase === 'PLAYING' && currentEntry && (
              <section
                aria-label="สถานะรอบปัจจุบัน"
                className="receipt-dashed border-b-[1.5px] border-dashed border-[#d4b9ab] py-3"
              >
                <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                  <div>
                    <p className="text-[11px] text-[#9a7c6e]">ROUND</p>
                    <p className="text-lg sm:text-xl font-bold text-[#3d281f]">
                      {currentIndex + 1}/{sessionWords.length}
                    </p>
                  </div>
                  <div className="border-x border-dashed border-[#e4cfc3]">
                    <p className="text-[11px] text-[#9a7c6e]">SCORE</p>
                    <p className="text-lg sm:text-xl font-bold text-[#3d281f]">{score}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#9a7c6e]">HINTS LEFT</p>
                    <p className="text-lg sm:text-xl font-bold text-[#b3711d]">
                      {hintsLeft}/{INITIAL_HINTS}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* PHASE 1: TITLE SCREEN */}
            {phase === 'TITLE' && (
              <div className="space-y-5">
                <div className="receipt-dashed pt-5 space-y-4">
                  <div className="text-center space-y-2">
                    <h2 className="font-display text-xl font-semibold text-[#3d281f]">
                      ยินดีต้อนรับสู่ร้านคำศัพท์!
                    </h2>
                    <p className="text-sm text-[#6e5246] leading-relaxed">
                      ทายคำศัพท์ภาษาอังกฤษจากคำจำกัดความสองภาษาให้ครบ 10 คำ
                      สะสมตราประทับและสติกเกอร์เฉลยลงบนใบเสร็จของคุณ
                    </p>
                  </div>

                  {/* Quick Rules Ledger */}
                  <div className="rounded-lg bg-[#faf3e6] p-4 font-mono text-xs space-y-2 tabular-nums">
                    <div className="flex items-center justify-between text-[#3d281f]">
                      <span>คะแนนเริ่มต้น (Start)</span>
                      <span className="font-bold">100</span>
                    </div>
                    <div className="flex items-center justify-between text-[#3b7a57]">
                      <span>ตอบถูก (YUM!)</span>
                      <span className="font-bold">+10</span>
                    </div>
                    <div className="flex items-center justify-between text-[#a63d4c]">
                      <span>ตอบผิด (OOPS)</span>
                      <span className="font-bold">-2</span>
                    </div>
                    <div className="flex items-center justify-between text-[#9e6115]">
                      <span>Unveil a Letter (3 ครั้ง/รอบ)</span>
                      <span className="font-bold">-1</span>
                    </div>
                    <div className="receipt-dashed-rose pt-2 mt-2 text-[#6e5246] font-sans text-xs space-y-1">
                      <p>• คำสั้น (≤ 5 ตัวอักษร): ใบ้เริ่มต้น 2 ตัว</p>
                      <p>• คำยาว (&gt; 5 ตัวอักษร): ใบ้เริ่มต้น 3 ตัว</p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => startSession('random')}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#3d281f] px-5 py-3 text-sm font-semibold text-[#fffdf7] transition-colors hover:bg-[#52372b] active:scale-[0.99] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-current shrink-0" aria-hidden="true" />
                    <span>เริ่มเกม · สุ่ม 10 คำศัพท์</span>
                  </button>

                  {stats.missedWords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startSession('review')}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#d97785] bg-[#f9e4e4]/70 px-5 py-2.5 text-sm font-semibold text-[#a63d4c] transition-colors hover:bg-[#f9e4e4] cursor-pointer whitespace-nowrap"
                    >
                      <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>ทบทวนคำที่พลาดจากรอบก่อน ({stats.missedWords.length} คำ)</span>
                    </button>
                  )}
                </div>

                {/* Subtle sample sticker preview */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <ReceiptStamp kind="YUM" rotate={-5} size="sm" />
                  <ReceiptStamp kind="PEEK" rotate={3} size="sm" />
                  <ReceiptStamp kind="OOPS" rotate={-3} size="sm" />
                </div>
              </div>
            )}

            {/* PHASE 2: ACTIVE RECEIPT PLAY */}
            {phase === 'PLAYING' && currentEntry && (
              <div className="space-y-5">
                {/* Previously printed receipt items */}
                {completedRecords.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] text-[#9a7c6e]">
                      รายการที่คิดเงินแล้ว
                    </p>
                    <ul className="space-y-1.5 font-mono text-xs">
                      {completedRecords.map((rec) => (
                        <li
                          key={rec.round}
                          className="flex items-center justify-between gap-2 text-[#6e5246] py-1 border-b border-dashed border-[#ebd9ce]"
                        >
                          <span className="truncate tabular-nums">
                            {String(rec.round).padStart(2, '0')}. {rec.entry.word}{' '}
                            <span className="font-sans text-[11px] text-[#9a7c6e]">
                              ({rec.entry.thaiTranslation})
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#3b7a57] font-semibold shrink-0 tabular-nums">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            {rec.netDelta >= 0 ? `+${rec.netDelta}` : rec.netDelta}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Current Active Item Card */}
                <div ref={activeCardRef} className="animate-paper-feed space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-[#9a7c6e] tabular-nums">
                        ITEM #{String(currentIndex + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono text-xs text-[#6e5246]">
                        {currentEntry.pos} ·{' '}
                        {currentEntry.word.replace(/[^A-Za-z]/g, '').length} letters
                      </span>
                    </div>
                    {mode === 'review' && (
                      <span className="font-mono text-[11px] text-[#a63d4c]">
                        โหมดทบทวน
                      </span>
                    )}
                  </div>

                  {/* Word letter blank slots */}
                  <WordSlots
                    word={currentEntry.word}
                    revealedIndices={revealedIndices}
                    newlyRevealedIndex={newlyRevealedIndex}
                    solved={currentSolved}
                  />

                  {/* Stamps printed on this item */}
                  {currentStamps.length > 0 && !currentSolved && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {currentStamps.slice(-5).map((st, idx) => (
                        <ReceiptStamp
                          key={st.id}
                          kind={st.kind}
                          delta={st.delta}
                          rotate={idx % 2 === 0 ? -5 : 4}
                          size="sm"
                          animated={idx === Math.min(currentStamps.length, 5) - 1}
                        />
                      ))}
                    </div>
                  )}

                  {/* Bilingual Definitions (Always visible BEFORE guessing!) */}
                  <div className="rounded-lg bg-[#faf3e6] p-4 space-y-2.5 border border-[#e7d6c7]">
                    <div>
                      <p className="font-mono text-[11px] text-[#9a7c6e]">
                        Definition (English)
                      </p>
                      <p className="mt-0.5 text-sm sm:text-[15px] font-medium text-[#3d281f] leading-relaxed">
                        {currentEntry.defEn}
                      </p>
                    </div>
                    <div className="receipt-dashed pt-2.5">
                      <p className="font-mono text-[11px] text-[#9a7c6e]">
                        Definition (Thai)
                      </p>
                      <p className="mt-0.5 text-sm sm:text-[15px] text-[#52372b] leading-relaxed">
                        {currentEntry.defTh}
                      </p>
                    </div>
                  </div>

                  {/* Post-Answer Reveal (ONLY when correct!) vs Guess Form */}
                  {currentSolved ? (
                    <StickerRevealCard
                      entry={currentEntry}
                      isLastRound={currentIndex + 1 >= sessionWords.length}
                      onNext={handleNextRound}
                    />
                  ) : (
                    <form onSubmit={handleGuessSubmit} className="space-y-3">
                      <div className={shakeInput ? 'animate-shake' : ''}>
                        <label
                          htmlFor="guess-input"
                          className="block font-mono text-xs text-[#6e5246] mb-1.5"
                        >
                          Enter your guess
                        </label>
                        <input
                          ref={inputRef}
                          id="guess-input"
                          type="text"
                          value={guess}
                          onChange={(e) => {
                            setGuess(e.target.value);
                            if (feedback) setFeedback(null);
                          }}
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="พิมพ์คำศัพท์ภาษาอังกฤษ..."
                          className="w-full min-h-[48px] rounded-lg border-2 border-[#d4b9ab] bg-white px-4 py-2.5 font-mono text-base font-semibold text-[#3d281f] placeholder:font-sans placeholder:font-normal placeholder:text-[#b89b8e] focus:border-[#3d281f] focus:outline-none transition-colors"
                        />
                      </div>

                      {feedback && (
                        <p
                          role="status"
                          className="rounded-md bg-[#f9e4e4]/75 border border-[#e6b8bf] px-3 py-2 text-xs sm:text-sm font-medium text-[#8f3240]"
                        >
                          {feedback}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                        <button
                          type="submit"
                          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#3d281f] px-5 py-2.5 text-sm font-semibold text-[#fffdf7] transition-colors hover:bg-[#52372b] active:scale-[0.99] cursor-pointer whitespace-nowrap"
                        >
                          <span>Submit Guess · ส่งคำตอบ</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleUnveilHint}
                          disabled={hintsLeft <= 0 || !nextBlankAvailable}
                          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#d4a459] bg-[#fdf2d6] px-4 py-2.5 text-sm font-semibold text-[#8a520e] transition-colors hover:bg-[#fae6b4] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Unveil a Letter</span>
                          <span className="font-mono text-xs tabular-nums">
                            ({hintsLeft})
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs text-[#9a7c6e]">
                        <span>กด Enter เพื่อส่งคำตอบได้ทันที</span>
                        <button
                          type="button"
                          onClick={() => setPhase('TITLE')}
                          className="inline-flex items-center gap-1 text-[#6e5246] hover:text-[#3d281f] underline underline-offset-2 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>กลับหน้าแรก</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* PHASE 3: END OF ROUND SUMMARY BILL */}
            {phase === 'SUMMARY' && (
              <SummaryReceipt
                receiptNo={receiptNo}
                dateLabel={dateLabel}
                score={score}
                hintsLeft={hintsLeft}
                bestScore={stats.bestScore}
                records={completedRecords}
                mode={mode}
                missedCount={stats.missedWords.length}
                onPlayAgain={(nextMode) => startSession(nextMode)}
              />
            )}
          </div>
          <div className="receipt-edge-bottom" aria-hidden="true" />
        </main>

        {/* Quiet Desktop Side Desk Ledger */}
        <aside className="hidden lg:block sticky top-8 space-y-4">
          <div className="rounded-xl bg-[#fffdf7] border border-[#e3d3c6] p-5 space-y-4 shadow-sm">
            <div>
              <p className="font-mono text-[11px] text-[#9a7c6e]">บันทึกคะแนนในเครื่อง</p>
              <div className="mt-2 flex items-center justify-between font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#6e5246]">
                  <Trophy className="h-4 w-4 text-[#b3711d]" aria-hidden="true" />
                  Best Score
                </span>
                <span className="text-lg font-bold text-[#3d281f]">
                  {stats.bestScore ?? '—'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-[#6e5246]">
                <span>รอบที่เล่นแล้ว</span>
                <span className="font-semibold text-[#3d281f]">{stats.gamesPlayed}</span>
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-[#6e5246]">
                <span>คำที่รอทบทวน</span>
                <span className="font-semibold text-[#a63d4c]">
                  {stats.missedWords.length}
                </span>
              </div>
            </div>

            <div className="receipt-dashed pt-4 space-y-2 text-xs text-[#6e5246] leading-relaxed">
              <p className="font-mono text-[11px] text-[#9a7c6e]">เกณฑ์ฉายาท้ายบิล</p>
              <p className="flex justify-between font-mono tabular-nums">
                <span>180+</span>
                <span className="font-sans">VIP Head Barista</span>
              </p>
              <p className="flex justify-between font-mono tabular-nums">
                <span>150–179</span>
                <span className="font-sans">Golden Member</span>
              </p>
              <p className="flex justify-between font-mono tabular-nums">
                <span>100–149</span>
                <span className="font-sans">Regular Customer</span>
              </p>
              <p className="flex justify-between font-mono tabular-nums">
                <span>&lt; 100</span>
                <span className="font-sans">Fresh Apprentice</span>
              </p>
            </div>
          </div>

          <p className="px-1 text-xs text-[#6e5246] leading-relaxed">
            ทำงานทั้งหมดในเบราว์เซอร์ บันทึกสถิติและคำผิดไว้ในเครื่องอัตโนมัติ ไม่ต้องต่อ API เพิ่ม
          </p>
        </aside>
      </div>
    </div>
  );
}
