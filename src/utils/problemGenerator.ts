import {
  MathProblem,
  OperationMode,
  OperationType,
  RangeLimit,
  TermCount,
} from '../types/math';

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function getProblemSignature(problem: {
  operation: OperationType;
  terms: number[];
  result: number;
  blankIndex: number;
}): string {
  const op = problem.operation === 'add' ? '+' : '-';
  return `${problem.terms.join(op)}=${problem.result}#${problem.blankIndex}`;
}

export function sanitizeBlankIndices(
  allowedBlankIndices: number[],
  termCount: TermCount
): number[] {
  const valid = Array.from(
    new Set(allowedBlankIndices.filter((idx) => idx >= 0 && idx <= termCount))
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : [1];
}

export function generateProblem(
  range: RangeLimit,
  operationMode: OperationMode,
  termCount: TermCount,
  allowedBlankIndices: number[],
  previousSignature?: string
): MathProblem {
  const validBlankPool = sanitizeBlankIndices(allowedBlankIndices, termCount);
  let attempt = 0;

  while (attempt < 30) {
    attempt += 1;

    const operation: OperationType =
      operationMode === 'mixed'
        ? Math.random() < 0.5
          ? 'add'
          : 'sub'
        : operationMode;

    const minTotal = termCount;
    let total: number;
    if (range === 20 && Math.random() < 0.72) {
      total = randomInt(11, 20);
    } else {
      total = randomInt(minTotal, range);
    }

    const allowZero = Math.random() < 0.08 && total >= termCount - 1;
    const minVal = allowZero ? 0 : 1;

    let terms: number[] = [];
    let result = 0;

    if (operation === 'add') {
      // a + b = d  OR  a + b + c = d, where d === total <= range
      result = total;
      if (termCount === 2) {
        const a = randomInt(minVal, Math.max(minVal, total - minVal));
        const b = total - a;
        terms = [a, b];
      } else {
        const maxA = total - minVal * 2;
        const a = randomInt(minVal, Math.max(minVal, maxA));
        const remaining = total - a;
        const maxB = remaining - minVal;
        const b = randomInt(minVal, Math.max(minVal, maxB));
        const c = total - a - b;
        terms = [a, b, c];
      }
    } else {
      // Subtraction: a - b = d  OR  a - b - c = d, where a === total <= range and all numbers >= 0
      const a = total;
      if (termCount === 2) {
        const b = randomInt(minVal, Math.max(minVal, a - minVal));
        const d = a - b;
        terms = [a, b];
        result = d;
      } else {
        const maxB = a - minVal * 2;
        const b = randomInt(minVal, Math.max(minVal, maxB));
        const remaining = a - b;
        const maxC = remaining - minVal;
        const c = randomInt(minVal, Math.max(minVal, maxC));
        const d = a - b - c;
        terms = [a, b, c];
        result = d;
      }
    }

    const blankIndex =
      validBlankPool[randomInt(0, validBlankPool.length - 1)];

    const sig = getProblemSignature({ operation, terms, result, blankIndex });
    if (sig === previousSignature && attempt < 30) {
      continue;
    }

    const answer = blankIndex < termCount ? terms[blankIndex] : result;

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      operation,
      terms,
      result,
      blankIndex,
      answer,
      range,
      termCount,
    };
  }

  // Fallback
  const op: OperationType = operationMode === 'sub' ? 'sub' : 'add';
  const fallbackTerms =
    op === 'add'
      ? termCount === 2
        ? [3, 5]
        : [2, 3, 4]
      : termCount === 2
      ? [8, 3]
      : [9, 3, 2];
  const fallbackResult =
    op === 'add'
      ? termCount === 2
        ? 8
        : 9
      : termCount === 2
      ? 5
      : 4;
  const blankIndex = validBlankPool[0] ?? 1;
  const answer =
    blankIndex < termCount ? fallbackTerms[blankIndex] : fallbackResult;

  return {
    id: `${Date.now()}-fallback`,
    operation: op,
    terms: fallbackTerms,
    result: fallbackResult,
    blankIndex,
    answer,
    range,
    termCount,
  };
}

export function formatEquationWithAnswer(
  problem: MathProblem,
  filledValue?: string
): string {
  const opSymbol = problem.operation === 'add' ? ' + ' : ' - ';
  const parts = problem.terms.map((val, idx) =>
    idx === problem.blankIndex ? (filledValue ?? '?') : String(val)
  );
  const rightSide =
    problem.blankIndex === problem.terms.length
      ? (filledValue ?? '?')
      : String(problem.result);
  return `${parts.join(opSymbol)} = ${rightSide}`;
}
