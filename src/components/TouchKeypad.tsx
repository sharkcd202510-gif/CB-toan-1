import React from 'react';
import { ArrowRight, Check, Delete } from 'lucide-react';
import { CheckStatus } from '../types/math';

interface TouchKeypadProps {
  userInput: string;
  status: CheckStatus;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onCheck: () => void;
  onNext: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const TouchKeypad: React.FC<TouchKeypadProps> = ({
  userInput,
  status,
  onDigit,
  onBackspace,
  onClear,
  onCheck,
  onNext,
}) => {
  const isSolved = status === 'correct';
  const canCheck = userInput.trim() !== '' && !isSolved;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-3.5 sm:p-5">
      {/* Numeric Grid 1-9, Clear, 0, Backspace */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={isSolved}
            onClick={() => onDigit(digit)}
            className="h-12 sm:h-13 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 border-b-4 active:border-b active:translate-y-[3px] text-2xl font-extrabold text-slate-900 tabular-nums transition-all duration-100 disabled:opacity-45 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={isSolved || userInput === ''}
          onClick={onClear}
          className="h-12 sm:h-13 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200 border-b-4 active:border-b active:translate-y-[3px] text-sm font-bold text-slate-600 transition-all duration-100 disabled:opacity-40 disabled:pointer-events-none select-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Xóa hết
        </button>

        <button
          type="button"
          disabled={isSolved}
          onClick={() => onDigit('0')}
          className="h-12 sm:h-13 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 border-b-4 active:border-b active:translate-y-[3px] text-2xl font-extrabold text-slate-900 tabular-nums transition-all duration-100 disabled:opacity-45 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          0
        </button>

        <button
          type="button"
          disabled={isSolved || userInput === ''}
          onClick={onBackspace}
          aria-label="Xóa một chữ số"
          className="h-12 sm:h-13 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200 border-b-4 active:border-b active:translate-y-[3px] text-slate-700 flex items-center justify-center transition-all duration-100 disabled:opacity-40 disabled:pointer-events-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Delete className="w-6 h-6" />
        </button>
      </div>

      {/* Primary Action Button: Kiểm tra or Bài tiếp theo */}
      <div className="mt-3.5 sm:mt-4">
        {isSolved ? (
          <button
            type="button"
            onClick={onNext}
            className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 border-b-4 border-emerald-800 active:border-b active:translate-y-[3px] text-white text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition-all duration-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <span>Bài tiếp theo</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={!canCheck}
            onClick={onCheck}
            className={`w-full h-14 rounded-2xl text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition-all duration-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              canCheck
                ? 'bg-blue-600 hover:bg-blue-700 border-b-4 border-blue-800 active:border-b active:translate-y-[3px] text-white'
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
