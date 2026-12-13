// Compare the old and new caption prompts on real photos.
// Usage: npm run compare-captions [-- warm|playful|poetic]
// Makes 30 Claude API calls (5 photos x 2 prompts x 3 runs) using ANTHROPIC_API_KEY from server/.env.
import { join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { captionImage } from '../server/claudeCaptioner.ts';
import { LEGACY_CAPTION_PROMPT, buildCaptionPrompt } from '../server/captionPrompt.ts';
import { checkCaption, MAX_WORDS, MIN_WORDS } from '../server/checkCaption.ts';
import { createImageDownloader } from '../server/downloadImage.ts';
import { DEFAULT_TONE, TONES, isTone } from '../src/captions/tones.ts';
import { pexelsImageUrl, pexelsPageUrl } from '../src/photos/pexels.ts';

const PHOTO_IDS = ['7322361', '32842391', '13197852', '16760863', '8317785'];
const RUNS = 3;
const COLUMN_WIDTH = 54;
const CHECK_NAMES = ['wordCountOk', 'noBannedPhrases', 'noEmoji', 'singleLine', 'passed'];

function readTone() {
  const tone = process.argv[2] ?? DEFAULT_TONE;
  if (!isTone(tone)) {
    console.error(`Unknown tone "${tone}". Use one of: ${TONES.join(', ')}.`);
    process.exit(1);
  }
  return tone;
}

function createClient() {
  try {
    process.loadEnvFile(join(import.meta.dirname, '../server/.env'));
  } catch {
    // Reported below as a missing key.
  }
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY is not set in server/.env.');
    process.exit(1);
  }
  return new Anthropic({ apiKey });
}

async function runPrompt(client, image, prompt) {
  try {
    const caption = await captionImage(client, image, prompt);
    return { caption, check: checkCaption(caption) };
  } catch (error) {
    return { error: error?.kind ?? 'unexpected error' };
  }
}

function describeChecks(run) {
  if (run.error) {
    return `ERROR: ${run.error}`;
  }
  const { check } = run;
  const problems = [];
  if (!check.wordCountOk) problems.push(`${check.wordCount} words, want ${MIN_WORDS}-${MAX_WORDS}`);
  if (check.bannedPhrases.length > 0) problems.push(`banned: ${check.bannedPhrases.join(', ')}`);
  if (!check.noEmoji) problems.push('has emoji');
  if (!check.singleLine) problems.push('more than one line');
  return check.passed ? `PASS (${check.wordCount} words)` : `FAIL: ${problems.join('; ')}`;
}

function wrap(text, width) {
  const lines = [];
  let line = '';
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  return lines.length > 0 || line ? [...lines, line] : [''];
}

function printSideBySide(label, left, right) {
  const leftLines = wrap(left, COLUMN_WIDTH);
  const rightLines = wrap(right, COLUMN_WIDTH);
  const height = Math.max(leftLines.length, rightLines.length);
  for (let i = 0; i < height; i++) {
    const prefix = i === 0 ? label.padEnd(6) : ''.padEnd(6);
    console.log(`${prefix}${(leftLines[i] ?? '').padEnd(COLUMN_WIDTH)} │ ${rightLines[i] ?? ''}`);
  }
}

function tally(runs) {
  const counts = Object.fromEntries(CHECK_NAMES.map((name) => [name, 0]));
  let errors = 0;
  for (const run of runs) {
    if (run.error) {
      errors++;
      continue;
    }
    const { check } = run;
    counts.wordCountOk += check.wordCountOk ? 1 : 0;
    counts.noBannedPhrases += check.bannedPhrases.length === 0 ? 1 : 0;
    counts.noEmoji += check.noEmoji ? 1 : 0;
    counts.singleLine += check.singleLine ? 1 : 0;
    counts.passed += check.passed ? 1 : 0;
  }
  return { counts, errors };
}

async function main() {
  const tone = readTone();
  const client = createClient();
  const downloadImage = createImageDownloader();
  const newPrompt = buildCaptionPrompt(tone);
  const allOld = [];
  const allNew = [];

  console.log(`Comparing caption prompts on ${PHOTO_IDS.length} photos, ${RUNS} runs each (new prompt tone: ${tone}).`);
  console.log(`Checks: ${MIN_WORDS}-${MAX_WORDS} words, no banned phrases, no emoji, single line.`);
  console.log('Note: the old prompt asked for at most 12 words, so short captions fail the word-count check.\n');

  for (const id of PHOTO_IDS) {
    console.log(`━━ Photo ${id}  ${pexelsPageUrl(id)}`);
    let image;
    try {
      image = await downloadImage(pexelsImageUrl(id));
    } catch (error) {
      console.log(`   Skipped: could not download (${error?.kind ?? 'unexpected error'}).\n`);
      continue;
    }

    const runIndexes = Array.from({ length: RUNS }, (_, i) => i);
    const [oldRuns, newRuns] = await Promise.all([
      Promise.all(runIndexes.map(() => runPrompt(client, image, LEGACY_CAPTION_PROMPT))),
      Promise.all(runIndexes.map(() => runPrompt(client, image, newPrompt))),
    ]);
    allOld.push(...oldRuns);
    allNew.push(...newRuns);

    printSideBySide('', 'OLD prompt', `NEW prompt (${tone})`);
    printSideBySide('', '─'.repeat(COLUMN_WIDTH), '─'.repeat(COLUMN_WIDTH));
    runIndexes.forEach((i) => {
      const oldRun = oldRuns[i];
      const newRun = newRuns[i];
      printSideBySide(`run ${i + 1}`, oldRun.caption ?? '', newRun.caption ?? '');
      printSideBySide('', `→ ${describeChecks(oldRun)}`, `→ ${describeChecks(newRun)}`);
    });
    console.log('');
  }

  const total = allOld.length;
  const oldTally = tally(allOld);
  const newTally = tally(allNew);
  console.log(`━━ Summary (passes out of ${total} per prompt)`);
  console.log(`${'check'.padEnd(18)}${'OLD'.padStart(6)}${'NEW'.padStart(6)}`);
  for (const name of CHECK_NAMES) {
    const label = name === 'passed' ? 'all checks' : name;
    console.log(`${label.padEnd(18)}${String(oldTally.counts[name]).padStart(6)}${String(newTally.counts[name]).padStart(6)}`);
  }
  if (oldTally.errors || newTally.errors) {
    console.log(`${'API errors'.padEnd(18)}${String(oldTally.errors).padStart(6)}${String(newTally.errors).padStart(6)}`);
  }
}

await main();
