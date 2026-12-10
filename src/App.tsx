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
} from 'lucide-react';
import {
  AppSettings,
  AttemptRecord,
  CheckStatus,
  MathProblem,
  PracticeStats,
} from './types/math';
import {
  formatEquationWithAnswer,
  generateProblem,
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

const SETTINGS_STORAGE_KEY = 'toan_lop1_settings_v2';
const STATS_STORAGE_KEY = 'toan_lop1_stats_v1';
const HISTORY_STORAGE_KEY = 'toan_lop1_history_v1';

const DEFAULT_SETTINGS: AppSettings = {
  range: 10,
  operationMode: 'add',
  termCount: 3,
  allowedBlankIndices: [0, 1, 2],
};

const DEFAULT_STATS: PracticeStats = {
  totalSolved: 0,
  correctCount: 0,
  currentStreak: 0,
  bestStreak: 0,
  stars: 0,
};

function loadSavedSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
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

    return { range, operationMode, termCount, allowedBlankIndices };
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
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadSavedSettings()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showVisualHelper, setShowVisualHelper] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  const [problem, setProblem] = useState<MathProblem>(() => {
    const initial = loadSavedSettings();
    return generateProblem(
      initial.range,
      initial.operationMode,
      initial.termCount,
      initial.allowedBlankIndices
    );
  });
  const [userInput, setUserInput] = useState<string>('');
  const [isBlankFocused, setIsBlankFocused] = useState<boolean>(false);
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [shakeKey, setShakeKey] = useState<number>(0);

  const [stats, setStats] = useState<PracticeStats>(() => loadSavedStats());
  const [history, setHistory] = useState<AttemptRecord[]>(() =>
    loadSavedHistory()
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

  const startNewProblem = useCallback(
    (activeSettings: AppSettings = settings) => {
      const prevSig = getProblemSignature(problem);
      const next = generateProblem(
        activeSettings.range,
        activeSettings.operationMode,
        activeSettings.termCount,
        activeSettings.allowedBlankIndices,
        prevSig
      );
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
    startNewProblem(nextSettings);
  };

  const handleFocusBlank = () => {
    if (status === 'correct') return;
    playTapSound(soundEnabled);
    setIsBlankFocused(true);
    if (status === 'incorrect') {
      setStatus('idle');
    }
  };

  const handleDigit = useCallback(
    (digit: string) => {
      if (status === 'correct') return;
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
    [status, soundEnabled]
  );

  const handleBackspace = useCallback(() => {
    if (status === 'correct') return;
    playTapSound(soundEnabled);
    if (status === 'incorrect') {
      setStatus('idle');
    }
    setUserInput((prev) => prev.slice(0, -1));
  }, [status, soundEnabled]);

  const handleClear = useCallback(() => {
    if (status === 'correct') return;
    playTapSound(soundEnabled);
    if (status === 'incorrect') {
      setStatus('idle');
    }
    setUserInput('');
  }, [status, soundEnabled]);

  const handleCheck = useCallback(() => {
    if (userInput.trim() === '' || status === 'correct') return;

    const numericAnswer = Number(userInput);
    const isCorrect = numericAnswer === problem.answer;

    const record: AttemptRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      equationDisplay: formatEquationWithAnswer(problem, userInput),
      userAnswer: numericAnswer,
      correctAnswer: problem.answer,
      isCorrect,
      timestamp: Date.now(),
    };

    setHistory((prev) => [record, ...prev].slice(0, 8));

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
  }, [userInput, status, problem, soundEnabled]);

  const handleNext = useCallback(() => {
    playTapSound(soundEnabled);
    startNewProblem();
  }, [soundEnabled, startNewProblem]);

  const handleResetProgress = () => {
    playTapSound(soundEnabled);
    setStats(DEFAULT_STATS);
    setHistory([]);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSettingsOpen) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete' || e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (status === 'correct') {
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
    handleDigit,
    handleBackspace,
    handleClear,
    handleCheck,
    handleNext,
    status,
  ]);

  const accuracy =
    stats.totalSolved > 0
      ? Math.round((stats.correctCount / stats.totalSolved) * 100)
      : 0;

  const opLabel =
    settings.operationMode === 'add'
      ? 'Phép cộng'
      : settings.operationMode === 'sub'
      ? 'Phép trừ'
      : 'Cộng & Trừ';

  return (
    <div className="min-h-dvh flex flex-col bg-[#f4f6f9] text-slate-900">
      {/* Compact Portrait Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-lg mx-auto h-full px-4 flex items-center justify-between gap-2">
          <span
            className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Toán Lớp 1
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                setSoundEnabled((prev) => !prev);
              }}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors"
            >
              {soundEnabled ? (
                <Volume2 className="w-5 h-5 text-blue-600" />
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
              className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>
      </header>

      {/* Portrait Vertical Workspace */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 sm:px-4 py-3 sm:py-4 flex flex-col gap-3">
        {/* Top section: Quiet Mode + Stats + Equation */}
        <div className="space-y-3">
          {/* Unboxed status & active configuration summary */}
          <div className="flex items-center justify-between gap-2 px-1 text-xs font-semibold text-slate-500 tabular-nums">
            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                setIsSettingsOpen(true);
              }}
              className="text-left hover:text-slate-800 transition-colors truncate"
            >
              {opLabel} · {settings.termCount} số · Phạm vi {settings.range}
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <span>{stats.stars} sao</span>
              <span aria-hidden="true">·</span>
              <span>Chuỗi {stats.currentStreak}</span>
              {stats.totalSolved > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{accuracy}%</span>
                </>
              )}
            </div>
          </div>

          <EquationBoard
            problem={problem}
            userInput={userInput}
            isBlankFocused={isBlankFocused}
            status={status}
            shakeKey={shakeKey}
            onFocusBlank={handleFocusBlank}
            onNewProblem={() => {
              playTapSound(soundEnabled);
              startNewProblem();
            }}
          />
        </div>

        {/* Numeric Keypad + Check Button */}
        <TouchKeypad
          userInput={userInput}
          status={status}
          onDigit={handleDigit}
          onBackspace={handleBackspace}
          onClear={handleClear}
          onCheck={handleCheck}
          onNext={handleNext}
        />

        {/* Visual Helper & Recent History below Keypad */}
        <div className="space-y-3 pb-2">
          <VisualCounter
            problem={problem}
            isOpen={showVisualHelper}
            onToggle={() => {
              playTapSound(soundEnabled);
              setShowVisualHelper((prev) => !prev);
            }}
          />

          {history.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900">
                    Bài vừa làm ({history.length})
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isHistoryOpen && (
                    <button
                      type="button"
                      onClick={handleResetProgress}
                      className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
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
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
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
                <ul className="mt-3 pt-2 border-t border-slate-100 divide-y divide-slate-100 animate-pop-in">
                  {history.slice(0, 8).map((item) => (
                    <li
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-3 text-sm tabular-nums"
                    >
                      <span className="font-bold text-slate-800">
                        {item.equationDisplay}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          item.isCorrect ? 'text-emerald-700' : 'text-amber-700'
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
              )}
            </div>
          )}
        </div>
      </main>

      {/* Settings Bottom Sheet / Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onApply={handleApplySettings}
      />
    </div>
  );
}
