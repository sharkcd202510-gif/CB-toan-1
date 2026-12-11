export type RangeLimit = 10 | 20;

export type TermCount = 2 | 3;

export type OperationType = 'add' | 'sub';

export type OperationMode = 'add' | 'sub' | 'mixed';

export interface AppSettings {
  range: RangeLimit;
  operationMode: OperationMode;
  termCount: TermCount;
  allowedBlankIndices: number[]; // indices 0..termCount (where termCount === result box d)
}

export interface MathProblem {
  id: string;
  operation: OperationType;
  terms: number[]; // length 2 (a, b) or 3 (a, b, c)
  result: number; // d
  blankIndex: number; // 0..terms.length-1 for left-side numbers, or terms.length for result (d)
  answer: number;
  range: RangeLimit;
  termCount: TermCount;
}

export type CheckStatus = 'idle' | 'correct' | 'incorrect';

export interface AttemptRecord {
  id: string;
  equationDisplay: string;
  userAnswer: number;
  correctAnswer: number;
  isCorrect: boolean;
  timestamp: number;
}

export interface TestQuestionLog {
  questionNumber: number;
  equationDisplay: string;
  correctAnswer: number;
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
