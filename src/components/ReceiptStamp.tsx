import { Check, Eye, X } from 'lucide-react';
import type { StampKind } from '../types';

interface ReceiptStampProps {
  kind: StampKind;
  delta?: number;
  rotate?: number;
  size?: 'sm' | 'md';
  animated?: boolean;
}

const STAMP_STYLE: Record<
  StampKind,
  { border: string; text: string; bg: string; label: string; defaultDelta: string }
> = {
  YUM: {
    border: 'border-[#3b7a57]',
    text: 'text-[#3b7a57]',
    bg: 'bg-[#e6f2ea]/85',
    label: 'YUM!',
    defaultDelta: '+10',
  },
  OOPS: {
    border: 'border-[#b84452]',
    text: 'text-[#a63d4c]',
    bg: 'bg-[#f9e4e4]/90',
    label: 'OOPS',
    defaultDelta: '-2',
  },
  PEEK: {
    border: 'border-[#b3711d]',
    text: 'text-[#9e6115]',
    bg: 'bg-[#fdf2d6]/90',
    label: 'PEEK',
    defaultDelta: '-1',
  },
};

export function ReceiptStamp({
  kind,
  delta,
  rotate = -6,
  size = 'md',
  animated = false,
}: ReceiptStampProps) {
  const s = STAMP_STYLE[kind];
  const deltaText =
    delta !== undefined ? (delta > 0 ? `+${delta}` : `${delta}`) : s.defaultDelta;

  const Icon = kind === 'YUM' ? Check : kind === 'OOPS' ? X : Eye;

  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded border-2 font-mono font-bold tracking-tight whitespace-nowrap shrink-0 tabular-nums select-none',
        s.border,
        s.text,
        s.bg,
        size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        animated ? 'animate-stamp' : '',
      ].join(' ')}
      style={{
        ['--stamp-rot' as string]: `${rotate}deg`,
        transform: animated ? undefined : `rotate(${rotate}deg)`,
      }}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3 stroke-[2.6]' : 'h-3.5 w-3.5 stroke-[2.6]'} aria-hidden="true" />
      <span>{s.label}</span>
      <span>{deltaText}</span>
    </span>
  );
}
