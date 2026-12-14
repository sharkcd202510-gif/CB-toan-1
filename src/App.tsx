import { useCallback, useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Award,
  Star,
  Flame,
  Music,
} from 'lucide-react';
import {
  AppSettings,
  AttemptRecord,
  CheckStatus,
  CompareOpMode,
  CompareSideTermCount,
  CompareSymbol,
  MathProblem,
  PracticeStats,
  TestQuestionLog,
  TestResultRecord,
} from './types/math';
import {
  formatEquationWithAnswer,
  generateProblemFromSettings,
  getProblemSignature,
  sanitizeBlankIndices,
} from './utils/problemGenerator';
import {
  playSuccessSound,
  playTapSound,
  playTryAgainSound,
} from './utils/sound';
import { EquationBoard } from './components/EquationBoard';
import { TouchKeypad } from './components/TouchKeypad';
import { VisualCounter } from './components/VisualCounter';
import { SettingsModal } from './components/SettingsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TestResultModal } from './components/TestResultModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useBackgroundMusic } from './hooks/useBackgroundMusic';

const SETTINGS_STORAGE_KEY = 'toan_lop1_settings_v3';
const STATS_STORAGE_KEY = 'toan_lop1_stats_v1';
const HISTORY_STORAGE_KEY = 'toan_lop1_history_v1';
const TEST_HISTORY_STORAGE_KEY = 'toan_lop1_test_history_v1';
const STUDENT_NAME_STORAGE_KEY = 'toan_lop1_student_name_v1';

const TOTAL_TEST_QUESTIONS = 10;

interface ActiveTestSession {
  studentName: string;
  currentQuestion: number; // 1..10
  score: number;
  logs: TestQuestionLog[];
  summaryLabel: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  exerciseMode: 'compute',
  range: 10,
  operationMode: 'add',
  termCount: 3,
  allowedBlankIndices: [0, 1, 2],
  compareLeftCount: 2,
  compareRightCount: 1,
  compareOpMode: 'add',
};

const DEFAULT_STATS: PracticeStats = {
  totalSolved: 0,
  correctCount: 0,
  currentStreak: 0,
  bestStreak: 0,
  stars: 0,
};

function sanitizeSideCount(val: unknown, fallback: CompareSideTermCount): CompareSideTermCount {
  return val === 1 || val === 2 || val === 3 ? val : fallback;
}

function sanitizeCompareOp(val: unknown): CompareOpMode {
  return val === 'add' || val === 'sub' || val === 'mixed' || val === 'random'
    ? val
    : 'add';
}

function loadSavedSettings(): AppSettings {
  try {
    const raw =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ??
      localStorage.getItem('toan_lop1_settings_v2');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const exerciseMode =
      parsed.exerciseMode === 'compare' ? 'compare' : 'compute';
    const range = parsed.range === 20 ? 20 : 10;
    const operationMode =
      parsed.operationMode === 'sub' || parsed.operationMode === 'mixed'
        ? parsed.operationMode
        : 'add';
    const termCount = parsed.termCount === 2 ? 2 : 3;
    const allowedBlankIndices = Array.isArray(parsed.allowedBlankIndices)
      ? sanitizeBlankIndices(parsed.allowedBlankIndices, termCount)
      : termCount === 2
      ? [0, 1]
      : [0, 1, 2];

    return {
      exerciseMode,
      range,
      operationMode,
      termCount,
      allowedBlankIndices,
      compareLeftCount: sanitizeSideCount(parsed.compareLeftCount, 2),
      compareRightCount: sanitizeSideCount(parsed.compareRightCount, 1),
      compareOpMode: sanitizeCompareOp(parsed.compareOpMode),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedStats(): PracticeStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PracticeStats>;
    return {
      totalSolved: Number(parsed.totalSolved) || 0,
      correctCount: Number(parsed.correctCount) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      stars: Number(parsed.stars) || 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function loadSavedHistory(): AttemptRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 8).map((item) => ({
      ...item,
      userAnswer: String(item.userAnswer ?? ''),
      correctAnswer: String(item.correctAnswer ?? ''),
    }));
  } catch {
    return [];
  }
}

function loadSavedTestHistory(): TestResultRecord[] {
  try {
    const raw = localStorage.getItem(TEST_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function loadSavedStudentName(): string {
  try {
    return localStorage.getItem(STUDENT_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function getSettingsSummaryLabel(s: AppSettings): string {
  if (s.exerciseMode === 'compare') {
    const op =
      s.compareOpMode === 'add'
        ? 'Cộng'
        : s.compareOpMode === 'sub'
        ? 'Trừ'
        : s.compareOpMode === 'mixed'
        ? 'Kết hợp'
        : 'Ngẫu nhiên';
    return `So sánh · ${s.compareLeftCount} và ${s.compareRightCount} số · ${op} · Phạm vi ${s.range}`;
  }

  const op =
    s.operationMode === 'add'
      ? 'Phép cộng'
      : s.operationMode === 'sub'
      ? 'Phép trừ'
      : 'Cộng & Trừ';
  return `${op} · ${s.termCount} số · Phạm vi ${s.range}`;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadSavedSettings()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const { bgmEnabled, toggleBgm } = useBackgroundMusic();
  const [showVisualHelper, setShowVisualHelper] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  const [lastStudentName, setLastStudentName] = useState<string>(() =>
    loadSavedStudentName()
  );
  const [testSession, setTestSession] = useState<ActiveTestSession | null>(
    null
  );
  const [completedTestResult, setCompletedTestResult] =
    useState<TestResultRecord | null>(null);

  const [problem, setProblem] = useState<MathProblem>(() =>
    generateProblemFromSettings(loadSavedSettings())
  );
  const [userInput, setUserInput] = useState<string>('');
  const [isBlankFocused, setIsBlankFocused] = useState<boolean>(false);
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [shakeKey, setShakeKey] = useState<number>(0);

  const [stats, setStats] = useState<PracticeStats>(() => loadSavedStats());
  const [history, setHistory] = useState<AttemptRecord[]>(() =>
    loadSavedHistory()
  );
  const [testHistory, setTestHistory] = useState<TestResultRecord[]>(() =>
    loadSavedTestHistory()
  );

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(
        TEST_HISTORY_STORAGE_KEY,
        JSON.stringify(testHistory)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [testHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDENT_NAME_STORAGE_KEY, lastStudentName);
    } catch {
      // Ignore storage quota errors
    }
  }, [lastStudentName]);

  const startNewProblem = useCallback(
    (activeSettings: AppSettings = settings) => {
      const prevSig = getProblemSignature(problem);
      const next = generateProblemFromSettings(activeSettings, prevSig);
      setProblem(next);
      setUserInput('');
      setIsBlankFocused(false);
      setStatus('idle');
    },
    [settings, problem]
  );

  const handleApplySettings = (nextSettings: AppSettings) => {
    playTapSound(soundEnabled);
    setSettings(nextSettings);
    setTestSession(null);
    startNewProblem(nextSettings);
  };

  const handleStartTest = (studentName: string, nextSettings: AppSettings) => {
    playTapSound(soundEnabled);
    setSettings(nextSettings);
    setLastStudentName(studentName);
    setCompletedTestResult(null);
    setShowVisualHelper(false);
    setTestSession({
      studentName,
      currentQuestion: 1,
      score: 0,
      logs: [],
      summaryLabel: getSettingsSummaryLabel(nextSettings),
    });
    startNewProblem(nextSettings);
  };

  const handleExitTest = () => {
    playTapSound(soundEnabled);
    setTestSession(null);
    startNewProblem();
  };

  const handleFocusBlank = () => {
    const isLocked =
      status === 'correct' || (!!testSession && status === 'incorrect');
    if (isLocked) return;
    playTapSound(soundEnabled);
    setIsBlankFocused(true);
    if (status === 'incorrect') {
      setStatus('idle');
    }
  };

  const handleDigit = useCallback(
    (digit: string) => {
      if (problem.kind !== 'compute') return;
      const isLocked =
        status === 'correct' || (!!testSession && status === 'incorrect');
      if (isLocked) return;

      playTapSound(soundEnabled);
      setIsBlankFocused(true);
      if (status === 'incorrect') {
        setStatus('idle');
      }

      setUserInput((prev) => {
        if (prev === '0') {
          return digit;
        }
        const combined = prev + digit;
        if (combined.length > 2) {
          return prev;
        }
        const num = Number(combined);
        if (num > 20) {
          return digit;
        }
        return combined;
      });
    },
    [problem.kind, status, testSession, soundEnabled]
  );

  const handleCompareSymbol = useCallback(
    (symbol: CompareSymbol) => {
      if (problem.kind !== 'compare') return;
      const isLocked =
        status === 'correct' || (!!testSession && status === 'incorrect');
      if (isLocked) return;

      playTapSound(soundEnabled);
      setIsBlankFocused(true);
      if (status === 'incorrect') {
        setStatus('idle');
      }
      setUserInput(symbol);
    },
    [problem.kind, status, testSession, soundEnabled]
  );

  const handleBackspace = useCallback(() => {
    const isLocked =
      status === 'correct' || (!!testSession && status === 'incorrect');
    if (isLocked) return;

    playTapSound(soundEnabled);
    if (status === 'incorrect') {
      setStatus('idle');
    }
    setUserInput((prev) => prev.slice(0, -1));
  }, [status, testSession, soundEnabled]);

  const handleClear = useCallback(() => {
    const isLocked =
      status === 'correct' || (!!testSession && status === 'incorrect');
    if (isLocked) return;

    playTapSound(soundEnabled);
    if (status === 'incorrect') {
      setStatus('idle');
    }
    setUserInput('');
  }, [status, testSession, soundEnabled]);

  const handleCheck = useCallback(() => {
    const isLocked =
      status === 'correct' || (!!testSession && status === 'incorrect');
    if (userInput.trim() === '' || isLocked) return;

    const isCorrect =
      problem.kind === 'compute'
        ? Number(userInput) === problem.answer
        : userInput === problem.answer;

    const eqDisplay = formatEquationWithAnswer(problem, userInput);
    const correctAnswerStr = String(problem.answer);

    const record: AttemptRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      equationDisplay: eqDisplay,
      userAnswer: userInput,
      correctAnswer: correctAnswerStr,
      isCorrect,
      timestamp: Date.now(),
    };
    setHistory((prev) => [record, ...prev].slice(0, 8));

    if (testSession) {
      const logItem: TestQuestionLog = {
        questionNumber: testSession.currentQuestion,
        equationDisplay: eqDisplay,
        correctAnswer: correctAnswerStr,
        isCorrect,
      };
      setTestSession((prev) =>
        prev
          ? {
              ...prev,
              score: isCorrect ? prev.score + 1 : prev.score,
              logs: [...prev.logs, logItem],
            }
          : null
      );
    }

    if (isCorrect) {
      playSuccessSound(soundEnabled);
      setStatus('correct');
      setStats((prev) => {
        const nextStreak = prev.currentStreak + 1;
        return {
          totalSolved: prev.totalSolved + 1,
          correctCount: prev.correctCount + 1,
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          stars: prev.stars + 1,
        };
      });
    } else {
      playTryAgainSound(soundEnabled);
      setStatus('incorrect');
      setShakeKey((k) => k + 1);
      setStats((prev) => ({
        ...prev,
        totalSolved: prev.totalSolved + 1,
        currentStreak: 0,
      }));
    }
  }, [userInput, status, testSession, problem, soundEnabled]);

  const handleNext = useCallback(() => {
    playTapSound(soundEnabled);

    if (testSession) {
      if (testSession.currentQuestion >= TOTAL_TEST_QUESTIONS) {
        const finalResult: TestResultRecord = {
          id: `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          studentName: testSession.studentName,
          score: testSession.score,
          totalQuestions: TOTAL_TEST_QUESTIONS,
          summaryLabel: testSession.summaryLabel,
          timestamp: Date.now(),
          logs: testSession.logs,
        };
        setTestHistory((prev) => [finalResult, ...prev].slice(0, 10));
        setCompletedTestResult(finalResult);
        setTestSession(null);
        setIsHistoryOpen(true);
        startNewProblem();
        return;
      }

      setTestSession((prev) =>
        prev
          ? {
              ...prev,
              currentQuestion: prev.currentQuestion + 1,
            }
          : null
      );
      startNewProblem();
      return;
    }

    startNewProblem();
  }, [soundEnabled, testSession, startNewProblem]);

  const handleResetProgress = () => {
    playTapSound(soundEnabled);
    setStats(DEFAULT_STATS);
    setHistory([]);
    setTestHistory([]);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSettingsOpen || completedTestResult) return;

      if (problem.kind === 'compare') {
        if (e.key === '<' || e.key === ',') {
          e.preventDefault();
          handleCompareSymbol('<');
          return;
        }
        if (e.key === '=' || e.key === ' ') {
          e.preventDefault();
          handleCompareSymbol('=');
          return;
        }
        if (e.key === '>' || e.key === '.') {
          e.preventDefault();
          handleCompareSymbol('>');
          return;
        }
      } else {
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          handleDigit(e.key);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleBackspace();
          return;
        }
      }

      if (e.key === 'Delete' || e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const isLocked =
          status === 'correct' || (!!testSession && status === 'incorrect');
        if (isLocked) {
          handleNext();
        } else {
          handleCheck();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isSettingsOpen,
    completedTestResult,
    problem.kind,
    handleDigit,
    handleCompareSymbol,
    handleBackspace,
    handleClear,
    handleCheck,
    handleNext,
    status,
    testSession,
  ]);

  const accuracy =
    stats.totalSolved > 0
      ? Math.round((stats.correctCount / stats.totalSolved) * 100)
      : 0;

  const totalHistoryCount = testHistory.length + history.length;

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-sky-50 via-indigo-50/40 to-amber-50/50 text-slate-900">
      {/* Compact Portrait Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b-2 border-sky-100">
        <div className="max-w-lg mx-auto h-full px-4 flex items-center justify-between gap-2">
          <span
            className="text-base sm:text-lg font-extrabold tracking-tight text-sky-700 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Toán Lớp 1
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                toggleBgm();
              }}
              aria-label={bgmEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
              title={bgmEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
              className={`min-h-[44px] min-w-[44px] px-2 rounded-xl inline-flex items-center justify-center transition-colors ${
                bgmEnabled
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'
                  : 'hover:bg-sky-50 text-slate-400'
              }`}
            >
              <Music className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                setSoundEnabled((prev) => !prev);
              }}
              aria-label={soundEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
              title={soundEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl hover:bg-sky-50 text-slate-700 inline-flex items-center justify-center transition-colors"
            >
              {soundEnabled ? (
                <Volume2 className="w-5 h-5 text-sky-600" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                setIsSettingsOpen(true);
              }}
              className="min-h-[44px] px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4 text-sky-600" />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>
      </header>

      {/* Portrait Vertical Workspace */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 sm:px-4 py-3 sm:py-4 flex flex-col gap-3">
        {/* Top section: Quiet Mode + Stats + Test Progress + Equation */}
        <div className="space-y-3">
          {testSession ? (
            <div className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-2xl p-3 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-xs sm:text-sm font-extrabold truncate">
                  Kiểm tra: {testSession.studentName} · Câu{' '}
                  {testSession.currentQuestion}/{TOTAL_TEST_QUESTIONS}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-violet-100 tabular-nums">
                    {testSession.score} điểm
                  </span>
                  <button
                    type="button"
                    onClick={handleExitTest}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold whitespace-nowrap transition-colors"
                  >
                    Thoát
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: TOTAL_TEST_QUESTIONS }).map((_, idx) => {
                  const qNum = idx + 1;
                  const log = testSession.logs.find(
                    (l) => l.questionNumber === qNum
                  );
                  let barColor = 'bg-white/25';
                  if (log) {
                    barColor = log.isCorrect ? 'bg-emerald-400' : 'bg-rose-400';
                  } else if (qNum === testSession.currentQuestion) {
                    barColor = 'bg-amber-300';
                  }
                  return (
                    <div
                      key={qNum}
                      className={`h-1.5 rounded-full transition-colors ${barColor}`}
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 px-1 text-xs font-semibold text-slate-600 tabular-nums">
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setIsSettingsOpen(true);
                }}
                className="text-left hover:text-sky-700 transition-colors truncate"
              >
                {getSettingsSummaryLabel(settings)}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {stats.stars}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-orange-700 font-bold">
                  <Flame className="w-3.5 h-3.5 fill-orange-400 text-orange-500" />
                  {stats.currentStreak}
                </span>
                {stats.totalSolved > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-emerald-700 font-bold">
                      {accuracy}%
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          <EquationBoard
            problem={problem}
            userInput={userInput}
            isBlankFocused={isBlankFocused}
            status={status}
            shakeKey={shakeKey}
            isTestMode={!!testSession}
            onFocusBlank={handleFocusBlank}
            onNewProblem={() => {
              playTapSound(soundEnabled);
              startNewProblem();
            }}
          />
        </div>

        {/* Numeric / Compare Keypad + Check Button */}
        <TouchKeypad
          mode={problem.kind}
          userInput={userInput}
          status={status}
          isTestMode={!!testSession}
          isLastTestQuestion={
            !!testSession && testSession.currentQuestion >= TOTAL_TEST_QUESTIONS
          }
          onDigit={handleDigit}
          onCompareSymbol={handleCompareSymbol}
          onBackspace={handleBackspace}
          onClear={handleClear}
          onCheck={handleCheck}
          onNext={handleNext}
        />

        {/* Visual Helper (Practice Mode only) & Recent History below Keypad */}
        <div className="space-y-3 pb-2">
          {!testSession && (
            <VisualCounter
              problem={problem}
              isOpen={showVisualHelper}
              onToggle={() => {
                playTapSound(soundEnabled);
                setShowVisualHelper((prev) => !prev);
              }}
            />
          )}

          {totalHistoryCount > 0 && (
            <div className="bg-white border-2 border-sky-100 rounded-3xl p-3.5 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900">
                    Bài vừa làm ({totalHistoryCount})
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isHistoryOpen && (
                    <button
                      type="button"
                      onClick={handleResetProgress}
                      className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      playTapSound(soundEnabled);
                      setIsHistoryOpen((prev) => !prev);
                    }}
                    aria-expanded={isHistoryOpen}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isHistoryOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Thu gọn</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Mở rộng</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {isHistoryOpen && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-3 animate-pop-in">
                  {testHistory.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-violet-700">
                        Kết quả kiểm tra
                      </div>
                      <ul className="space-y-1.5">
                        {testHistory.map((testItem) => (
                          <li
                            key={testItem.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-violet-50/80 border border-violet-200/80 text-xs sm:text-sm"
                          >
                            <div className="min-w-0">
                              <div className="font-extrabold text-violet-950 truncate inline-flex items-center gap-1.5">
                                <Award className="w-4 h-4 text-violet-600 shrink-0" />
                                <span>
                                  {testItem.studentName} đạt {testItem.score}{' '}
                                  điểm/{testItem.totalQuestions}
                                </span>
                              </div>
                              <div className="text-[11px] text-violet-700 font-medium truncate">
                                {testItem.summaryLabel}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {history.length > 0 && (
                    <div>
                      {testHistory.length > 0 && (
                        <div className="text-xs font-bold text-slate-500 mb-1">
                          Từng phép tính
                        </div>
                      )}
                      <ul className="divide-y divide-slate-100">
                        {history.slice(0, 8).map((item) => (
                          <li
                            key={item.id}
                            className="py-2 flex items-center justify-between gap-3 text-sm tabular-nums"
                          >
                            <span className="font-bold text-slate-800">
                              {item.equationDisplay}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-bold ${
                                item.isCorrect
                                  ? 'text-emerald-700'
                                  : 'text-rose-600'
                              }`}
                            >
                              {item.isCorrect ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Đúng</span>
                                </>
                              ) : (
                                <>
                                  <X className="w-3.5 h-3.5" />
                                  <span>Đáp án {item.correctAnswer}</span>
                                </>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Settings & Test Setup Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        defaultStudentName={lastStudentName}
        onClose={() => setIsSettingsOpen(false)}
        onApply={handleApplySettings}
        onStartTest={handleStartTest}
      />

      {/* Final 10-Question Test Score Modal */}
      <TestResultModal
        result={completedTestResult}
        onRetake={() => {
          if (!completedTestResult) return;
          handleStartTest(completedTestResult.studentName, settings);
        }}
        onExitToPractice={() => {
          playTapSound(soundEnabled);
          setCompletedTestResult(null);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
