import { isLetter } from '../utils/gameLogic';

interface WordSlotsProps {
  word: string;
  revealedIndices: number[];
  newlyRevealedIndex: number | null;
  solved?: boolean;
}

export function WordSlots({
  word,
  revealedIndices,
  newlyRevealedIndex,
  solved = false,
}: WordSlotsProps) {
  const revealedSet = new Set(revealedIndices);
  const chars = word.split('');
  const isLong = chars.length >= 10;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-2"
      role="group"
      aria-label="ช่องใบ้ตัวอักษรคำศัพท์"
    >
      {chars.map((ch, idx) => {
        if (!isLetter(ch)) {
          return (
            <span
              key={idx}
              className="font-mono text-xl font-bold text-[#6e5246] px-0.5 select-none"
              aria-hidden="true"
            >
              {ch}
            </span>
          );
        }

        const isShown = solved || revealedSet.has(idx);
        const isFreshHint = !solved && newlyRevealedIndex === idx;

        return (
          <span
            key={idx}
            className={[
              'inline-flex items-center justify-center rounded-md border-2 font-mono font-bold uppercase transition-colors select-none',
              isLong ? 'h-10 w-8 sm:h-11 sm:w-9 text-base sm:text-lg' : 'h-11 w-9 sm:h-12 sm:w-10 text-lg sm:text-xl',
              solved
                ? 'border-[#3b7a57] bg-[#e6f2ea] text-[#28573d]'
                : isFreshHint
                  ? 'border-[#b3711d] bg-[#fdf2d6] text-[#8a520e] animate-stamp'
                  : isShown
                    ? 'border-[#8c6b5a] bg-[#faf3e6] text-[#3d281f]'
                    : 'border-dashed border-[#c9a99b] bg-white text-[#b89b8e]',
            ].join(' ')}
            style={isFreshHint ? { ['--stamp-rot' as string]: '0deg' } : undefined}
          >
            {isShown ? ch.toUpperCase() : '_'}
          </span>
        );
      })}
    </div>
  );
}
