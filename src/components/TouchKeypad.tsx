import React from 'react';
import { ArrowRight, Award, Check, Delete } from 'lucide-react';
import { CheckStatus, CompareSymbol, ExerciseMode } from '../types/math';

interface TouchKeypadProps {
  mode: ExerciseMode;
  userInput: string;
  status: CheckStatus;
  isTestMode?: boolean;
  isLastTestQuestion?: boolean;
  onDigit: (digit: string) => void;
  onCompareSymbol: (symbol: CompareSymbol) => void;
  onBackspace: () => void;
  onClear: () => void;
  onCheck: () => void;
  onNext: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

const COMPARE_OPTIONS: {
  symbol: CompareSymbol;
  label: string;
  colorClass: string;
  activeClass: string;
}[] = [
  {
    symbol: '<',
    label: 'Bé hơn',
    colorClass:
      'bg-sky-50/80 hover:bg-sky-100 border-sky-200 border-b-sky-300 text-sky-900',
    activeClass:
      'bg-sky-600 border-sky-700 border-b-sky-800 text-white shadow-sm',
  },
  {
    symbol: '=',
    label: 'Bằng nhau',
    colorClass:
      'bg-amber-50/80 hover:bg-amber-100 border-amber-200 border-b-amber-300 text-amber-900',
    activeClass:
      'bg-amber-500 border-amber-600 border-b-amber-700 text-white shadow-sm',
  },
  {
    symbol: '>',
    label: 'Lớn hơn',
    colorClass:
      'bg-violet-50/80 hover:bg-violet-100 border-violet-200 border-b-violet-300 text-violet-900',
    activeClass:
      'bg-violet-600 border-violet-700 border-b-violet-800 text-white shadow-sm',
  },
];

export const TouchKeypad: React.FC<TouchKeypadProps> = ({
  mode,
  userInput,
  status,
  isTestMode = false,
  isLastTestQuestion = false,
  onDigit,
  onCompareSymbol,
  onBackspace,
  onClear,
  onCheck,
  onNext,
}) => {
  const isLocked = status === 'correct' || (isTestMode && status === 'incorrect');
  const canCheck = userInput.trim() !== '' && !isLocked;

  return (
    <div className="bg-white border-2 border-sky-100 rounded-3xl p-3.5 sm:p-5 shadow-sm">
      {mode === 'compute' ? (
        /* Numeric Grid 1-9, Clear, 0, Backspace */
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={isLocked}
              onClick={() => onDigit(digit)}
              className="h-12 sm:h-13 rounded-2xl bg-sky-50/70 hover:bg-sky-100 border border-sky-200 border-b-4 border-b-sky-300 active:border-b active:translate-y-[3px] text-2xl font-extrabold text-slate-900 tabular-nums transition-all duration-100 disabled:opacity-45 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={isLocked || userInput === ''}
            onClick={onClear}
            className="h-12 sm:h-13 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 border-b-4 border-b-rose-300 active:border-b active:translate-y-[3px] text-sm font-bold text-rose-700 transition-all duration-100 disabled:opacity-40 disabled:pointer-events-none select-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            Xóa hết
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => onDigit('0')}
            className="h-12 sm:h-13 rounded-2xl bg-sky-50/70 hover:bg-sky-100 border border-sky-200 border-b-4 border-b-sky-300 active:border-b active:translate-y-[3px] text-2xl font-extrabold text-slate-900 tabular-nums transition-all duration-100 disabled:opacity-45 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            0
          </button>

          <button
            type="button"
            disabled={isLocked || userInput === ''}
            onClick={onBackspace}
            aria-label="Xóa một chữ số"
            className="h-12 sm:h-13 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 border-b-4 border-b-amber-300 active:border-b active:translate-y-[3px] text-amber-800 flex items-center justify-center transition-all duration-100 disabled:opacity-40 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      ) : (
        /* Comparison Symbols Grid (<, =, >) */
        <div className="grid grid-cols-3 gap-3">
          {COMPARE_OPTIONS.map((opt) => {
            const isSelected = userInput === opt.symbol;
            return (
              <button
                key={opt.symbol}
                type="button"
                disabled={isLocked}
                onClick={() => onCompareSymbol(opt.symbol)}
                aria-label={`Chọn dấu ${opt.label} (${opt.symbol})`}
                aria-pressed={isSelected}
                className={`h-22 sm:h-24 rounded-2xl border border-b-4 active:border-b active:translate-y-[3px] flex flex-col items-center justify-center transition-all duration-100 disabled:opacity-55 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSelected ? opt.activeClass : opt.colorClass
                }`}
              >
                <span
                  className="text-4xl sm:text-5xl font-extrabold leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {opt.symbol}
                </span>
                <span
                  className={`text-xs font-bold mt-1.5 ${
                    isSelected ? 'text-white/90' : 'text-slate-600'
                  }`}
                >
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Primary Action Button */}
      <div className="mt-3.5 sm:mt-4">
        {isLocked ? (
          <button
            type="button"
            onClick={onNext}
            className={`w-full h-13 sm:h-14 rounded-2xl border-b-4 active:border-b active:translate-y-[3px] text-white text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition-all duration-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isTestMode && isLastTestQuestion
                ? 'bg-violet-600 hover:bg-violet-700 border-violet-800 focus-visible:outline-violet-600'
                : 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 focus-visible:outline-emerald-600'
            }`}
          >
            {isTestMode && isLastTestQuestion ? (
              <>
                <Award className="w-5 h-5" />
                <span>Xem kết quả</span>
              </>
            ) : (
              <>
                <span>{isTestMode ? 'Câu tiếp theo' : 'Bài tiếp theo'}</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canCheck}
            onClick={onCheck}
            className={`w-full h-13 sm:h-14 rounded-2xl text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition-all duration-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              canCheck
                ? 'bg-indigo-600 hover:bg-indigo-700 border-b-4 border-indigo-800 active:border-b active:translate-y-[3px] text-white'
                : 'bg-slate-200 text-slate-400 border-b-4 border-slate-300 cursor-not-allowed'
            }`}
          >
            <Check className="w-5 h-5 stroke-[2.75]" />
            <span>Kiểm tra</span>
          </button>
        )}
      </div>
    </div>
  );
};
