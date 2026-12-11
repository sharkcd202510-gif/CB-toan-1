import {
  AppSettings,
  CompareOpMode,
  CompareProblem,
  CompareSide,
  CompareSideTermCount,
  CompareSymbol,
  ComputeProblem,
  MathProblem,
  OperationMode,
  OperationType,
  RangeLimit,
  TermCount,
} from '../types/math';

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function formatCompareSide(side: CompareSide): string {
  if (side.terms.length === 1) {
    return String(side.terms[0]);
  }
  let out = String(side.terms[0]);
  for (let i = 0; i < side.operators.length; i++) {
    const op = side.operators[i] === 'add' ? ' + ' : ' - ';
    out += op + String(side.terms[i + 1]);
  }
  return out;
}

export function getProblemSignature(problem: MathProblem): string {
  if (problem.kind === 'compute') {
    const op = problem.operation === 'add' ? '+' : '-';
    return `compute:${problem.terms.join(op)}=${problem.result}#${problem.blankIndex}`;
  }
  return `compare:${formatCompareSide(problem.left)}?${formatCompareSide(problem.right)}`;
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

export function generateComputeProblem(
  range: RangeLimit,
  operationMode: OperationMode,
  termCount: TermCount,
  allowedBlankIndices: number[],
  previousSignature?: string
): ComputeProblem {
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

    const blankIndex = validBlankPool[randomInt(0, validBlankPool.length - 1)];

    const candidate: ComputeProblem = {
      kind: 'compute',
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      operation,
      terms,
      result,
      blankIndex,
      answer: blankIndex < termCount ? terms[blankIndex] : result,
      range,
      termCount,
    };

    if (
      getProblemSignature(candidate) === previousSignature &&
      attempt < 30
    ) {
      continue;
    }

    return candidate;
  }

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
    op === 'add' ? (termCount === 2 ? 8 : 9) : termCount === 2 ? 5 : 4;
  const blankIndex = validBlankPool[0] ?? 1;

  return {
    kind: 'compute',
    id: `${Date.now()}-fallback`,
    operation: op,
    terms: fallbackTerms,
    result: fallbackResult,
    blankIndex,
    answer: blankIndex < termCount ? fallbackTerms[blankIndex] : fallbackResult,
    range,
    termCount,
  };
}

function pickSideOperators(
  count: CompareSideTermCount,
  opMode: CompareOpMode
): OperationType[] {
  if (count === 1) return [];
  const opCount = count - 1;

  if (opMode === 'add') {
    return Array.from({ length: opCount }, () => 'add');
  }
  if (opMode === 'sub') {
    return Array.from({ length: opCount }, () => 'sub');
  }
  if (opMode === 'mixed') {
    if (opCount === 2) {
      return Math.random() < 0.5 ? ['add', 'sub'] : ['sub', 'add'];
    }
    return [Math.random() < 0.5 ? 'add' : 'sub'];
  }

  // 'random': either uniform side op or per-operator random
  if (Math.random() < 0.5) {
    const singleOp: OperationType = Math.random() < 0.5 ? 'add' : 'sub';
    return Array.from({ length: opCount }, () => singleOp);
  }
  return Array.from({ length: opCount }, () =>
    Math.random() < 0.5 ? 'add' : 'sub'
  );
}

function generateCompareSide(
  termCount: CompareSideTermCount,
  range: RangeLimit,
  opMode: CompareOpMode,
  targetValue?: number
): CompareSide | null {
  const operators = pickSideOperators(termCount, opMode);

  if (termCount === 1) {
    const val =
      targetValue !== undefined
        ? targetValue
        : range === 20 && Math.random() < 0.65
        ? randomInt(10, 20)
        : randomInt(1, range);
    if (val < 0 || val > range) return null;
    return { terms: [val], operators: [], value: val };
  }

  // Try building valid Grade-1 terms (each >= 0, all intermediate & final sums within [0..range])
  for (let tries = 0; tries < 40; tries++) {
    const allowZero = Math.random() < 0.06;
    const minVal = allowZero ? 0 : 1;

    if (termCount === 2) {
      const op = operators[0];
      if (op === 'add') {
        const sum =
          targetValue !== undefined
            ? targetValue
            : range === 20 && Math.random() < 0.65
            ? randomInt(11, 20)
            : randomInt(minVal * 2 || 1, range);
        if (sum < 0 || sum > range) return null;
        if (sum < minVal * 2) {
          const a = randomInt(0, sum);
          return { terms: [a, sum - a], operators, value: sum };
        }
        const a = randomInt(minVal, sum - minVal);
        return { terms: [a, sum - a], operators, value: sum };
      } else {
        // a - b = diff
        const diff =
          targetValue !== undefined
            ? targetValue
            : randomInt(minVal, Math.max(minVal, range - 1));
        if (diff < 0 || diff > range) return null;
        const maxA = range;
        const minA = Math.min(maxA, diff + minVal);
        const a = randomInt(minA, maxA);
        const b = a - diff;
        if (a <= range && b >= 0) {
          return { terms: [a, b], operators, value: diff };
        }
      }
    } else {
      // termCount === 3: evaluate left to right: (a op1 b) op2 c
      const [op1, op2] = operators;
      const finalVal =
        targetValue !== undefined
          ? targetValue
          : range === 20 && Math.random() < 0.6
          ? randomInt(10, 20)
          : randomInt(1, range);
      if (finalVal < 0 || finalVal > range) return null;

      // Pick c and compute intermediate value after (a op1 b)
      let c = 0;
      let mid = 0;
      if (op2 === 'add') {
        // mid + c = finalVal
        const maxC = finalVal;
        if (maxC < minVal && finalVal === 0) {
          c = 0;
          mid = 0;
        } else {
          c = randomInt(
            finalVal >= minVal ? minVal : 0,
            Math.max(0, finalVal)
          );
          mid = finalVal - c;
        }
      } else {
        // mid - c = finalVal -> mid = finalVal + c <= range
        const maxC = range - finalVal;
        if (maxC < 0) continue;
        c =
          maxC >= minVal
            ? randomInt(minVal, maxC)
            : randomInt(0, maxC);
        mid = finalVal + c;
      }

      if (mid < 0 || mid > range) continue;

      if (op1 === 'add') {
        const a =
          mid >= minVal * 2
            ? randomInt(minVal, mid - minVal)
            : randomInt(0, mid);
        const b = mid - a;
        if (a >= 0 && b >= 0 && mid <= range) {
          return { terms: [a, b, c], operators, value: finalVal };
        }
      } else {
        // a - b = mid -> a = mid + b <= range
        const maxB = range - mid;
        if (maxB < 0) continue;
        const b =
          maxB >= minVal ? randomInt(minVal, maxB) : randomInt(0, maxB);
        const a = mid + b;
        if (a <= range && b >= 0) {
          return { terms: [a, b, c], operators, value: finalVal };
        }
      }
    }
  }

  return null;
}

export function generateCompareProblem(
  range: RangeLimit,
  leftCount: CompareSideTermCount,
  rightCount: CompareSideTermCount,
  opMode: CompareOpMode,
  previousSignature?: string
): CompareProblem {
  for (let attempt = 0; attempt < 40; attempt++) {
    const roll = Math.random();
    const desiredRel: CompareSymbol =
      roll < 0.3 ? '=' : roll < 0.65 ? '<' : '>';

    const left = generateCompareSide(leftCount, range, opMode);
    if (!left) continue;

    let targetRight: number | undefined;
    if (desiredRel === '=') {
      targetRight = left.value;
    } else if (desiredRel === '<' && left.value < range) {
      targetRight = randomInt(
        left.value + 1,
        Math.min(range, left.value + (range === 20 ? 7 : 5))
      );
    } else if (desiredRel === '>' && left.value > 0) {
      targetRight = randomInt(
        Math.max(0, left.value - (range === 20 ? 7 : 5)),
        left.value - 1
      );
    }

    const right = generateCompareSide(rightCount, range, opMode, targetRight);
    if (!right) continue;

    // Avoid exact mirror duplicates on '=' (e.g. 3 + 5 ? 3 + 5) when avoidable
    if (
      left.value === right.value &&
      formatCompareSide(left) === formatCompareSide(right) &&
      attempt < 30
    ) {
      continue;
    }

    const answer: CompareSymbol =
      left.value < right.value ? '<' : left.value > right.value ? '>' : '=';

    const candidate: CompareProblem = {
      kind: 'compare',
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      left,
      right,
      answer,
      range,
    };

    if (
      getProblemSignature(candidate) === previousSignature &&
      attempt < 35
    ) {
      continue;
    }

    return candidate;
  }

  // Safe fallback
  const left: CompareSide =
    leftCount === 1
      ? { terms: [6], operators: [], value: 6 }
      : leftCount === 2
      ? { terms: [3, 5], operators: ['add'], value: 8 }
      : { terms: [2, 3, 4], operators: ['add', 'add'], value: 9 };
  const right: CompareSide =
    rightCount === 1
      ? { terms: [7], operators: [], value: 7 }
      : rightCount === 2
      ? { terms: [4, 5], operators: ['add'], value: 9 }
      : { terms: [1, 2, 3], operators: ['add', 'add'], value: 6 };

  return {
    kind: 'compare',
    id: `${Date.now()}-compare-fallback`,
    left,
    right,
    answer:
      left.value < right.value ? '<' : left.value > right.value ? '>' : '=',
    range,
  };
}

export function generateProblemFromSettings(
  settings: AppSettings,
  previousSignature?: string
): MathProblem {
  if (settings.exerciseMode === 'compare') {
    return generateCompareProblem(
      settings.range,
      settings.compareLeftCount,
      settings.compareRightCount,
      settings.compareOpMode,
      previousSignature
    );
  }

  return generateComputeProblem(
    settings.range,
    settings.operationMode,
    settings.termCount,
    settings.allowedBlankIndices,
    previousSignature
  );
}

export function formatEquationWithAnswer(
  problem: MathProblem,
  filledValue?: string
): string {
  if (problem.kind === 'compute') {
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

  const symbol = filledValue && filledValue.trim() !== '' ? filledValue : '?';
  return `${formatCompareSide(problem.left)} ${symbol} ${formatCompareSide(
    problem.right
  )}`;
}
