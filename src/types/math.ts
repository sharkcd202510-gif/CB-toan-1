export type RangeLimit = 10 | 20;

export type TermCount = 2 | 3;

export type OperationType = 'add' | 'sub';

export type OperationMode = 'add' | 'sub' | 'mixed';

export type ExerciseMode = 'compute' | 'compare';

export type CompareSideTermCount = 1 | 2 | 3;

export type CompareOpMode = 'add' | 'sub' | 'mixed' | 'random';

export type CompareSymbol = '<' | '=' | '>';

export interface AppSettings {
  exerciseMode: ExerciseMode;
  range: RangeLimit;
  // Dạng 1: Tính toán
  operationMode: OperationMode;
  termCount: TermCount;
  allowedBlankIndices: number[]; // indices 0..termCount (where termCount === result box d)
  // Dạng 2: So sánh
  compareLeftCount: CompareSideTermCount;
  compareRightCount: CompareSideTermCount;
  compareOpMode: CompareOpMode;
}

export interface ComputeProblem {
  kind: 'compute';
  id: string;
  operation: OperationType;
  terms: number[]; // length 2 (a, b) or 3 (a, b, c)
  result: number; // d
  blankIndex: number; // 0..terms.length-1 for left-side numbers, or terms.length for result (d)
  answer: number;
  range: RangeLimit;
  termCount: TermCount;
}

export interface CompareSide {
  terms: number[]; // length 1, 2, or 3
  operators: OperationType[]; // length terms.length - 1
  value: number;
}

export interface CompareProblem {
  kind: 'compare';
  id: string;
  left: CompareSide;
  right: CompareSide;
  answer: CompareSymbol;
  range: RangeLimit;
}

export type MathProblem = ComputeProblem | CompareProblem;

export type CheckStatus = 'idle' | 'correct' | 'incorrect';

export interface AttemptRecord {
  id: string;
  equationDisplay: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timestamp: number;
}

export interface TestQuestionLog {
  questionNumber: number;
  equationDisplay: string;
  correctAnswer: string;
  isCorrect: boolean;
}

export interface TestResultRecord {
  id: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  summaryLabel: string;
  timestamp: number;
  logs?: TestQuestionLog[];
}

export interface PracticeStats {
  totalSolved: number;
  correctCount: number;
  currentStreak: number;
  bestStreak: number;
  stars: number;
}
