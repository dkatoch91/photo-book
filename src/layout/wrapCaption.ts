export const ELLIPSIS = '…';

type Measure = (text: string) => number;

function splitIntoLines(words: string[], maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && measure(candidate) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  return current ? [...lines, current] : lines;
}

function withEllipsis(text: string, maxWidth: number, measure: Measure): string | null {
  let kept = text;
  while (kept && measure(`${kept.trimEnd()}${ELLIPSIS}`) > maxWidth) {
    kept = kept.slice(0, -1);
  }
  const line = `${kept.trimEnd()}${ELLIPSIS}`;
  return measure(line) <= maxWidth ? line : null;
}

function finishWith(lines: string[], lastLine: string | null): string[] {
  return lastLine === null ? lines : [...lines, lastLine];
}

export function wrapCaption(text: string, maxWidth: number, maxLines: number, measure: Measure): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines < 1) {
    return [];
  }
  const lines = splitIntoLines(words, maxWidth, measure);

  for (let i = 0; i < lines.length; i++) {
    const isLastAllowedLine = i === maxLines - 1;
    if (isLastAllowedLine && lines.length > maxLines) {
      return finishWith(lines.slice(0, i), withEllipsis(lines.slice(i).join(' '), maxWidth, measure));
    }
    if (measure(lines[i]) > maxWidth) {
      return finishWith(lines.slice(0, i), withEllipsis(lines[i], maxWidth, measure));
    }
  }
  return lines;
}
