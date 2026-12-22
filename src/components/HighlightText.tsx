import type { RangeTuple } from 'fuse.js';
import { getHighlightSegments } from '../lib/search';

interface HighlightTextProps {
  text: string;
  indices?: readonly RangeTuple[];
  className?: string;
}

export function HighlightText({ text, indices = [], className }: HighlightTextProps) {
  const segments = getHighlightSegments(text, indices);

  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.highlight ? (
          <mark
            key={i}
            className="rounded-xs bg-amber-200/80 px-0.5 text-inherit dark:bg-amber-400/30"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </span>
  );
}
