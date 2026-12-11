import React from 'react';
import { CheckCircle2, AlertCircle, RotateCw } from 'lucide-react';
import { CheckStatus, MathProblem } from '../types/math';

interface EquationBoardProps {
  problem: MathProblem;
  userInput: string;
  isBlankFocused: boolean;
  status: CheckStatus;
  shakeKey: number;
  isTestMode?: boolean;
  onFocusBlank: () => void;
  onNewProblem: () => void;
}

const KNOWN_TILE_PALETTES = [
  'bg-sky-50 border-sky-200 text-sky-900',
  'bg-violet-50 border-violet-200 text-violet-900',
  'bg-teal-50 border-teal-200 text-teal-900',
  'bg-amber-50 border-amber-200 text-amber-900',
];

export const EquationBoard: React.FC<EquationBoardProps> = ({
  problem,
  userInput,
  isBlankFocused,
  status,
  shakeKey,
  isTestMode = false,
  onFocusBlank,
  onNewProblem,
}) => {
  const is3Terms = problem.termCount === 3;
  const opSymbol = problem.operation === 'add' ? '+' : '-';

  const renderNumberTile = (value: number, index: number) => {
    const isBlank = problem.blankIndex === index;

    if (!isBlank) {
      const palette =
        index === problem.terms.length
          ? KNOWN_TILE_PALETTES[3]
          : KNOWN_TILE_PALETTES[index % 3];

      return (
        <div
          key={`tile-${index}`}
          className={`flex items-center justify-center rounded-2xl border-2 font-extrabold tabular-nums select-none shadow-xs ${palette} ${
            is3Terms
              ? 'w-13 h-14 text-2xl sm:w-16 sm:h-16 sm:text-3xl'
              : 'w-16 h-16 text-3xl sm:w-20 sm:h-20 sm:text-4xl'
          }`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {value}
        </div>
      );
    }

    let tileStyle =
      'bg-gradient-to-b from-sky-50 to-blue-50 border-2 border-dashed border-blue-400 text-blue-700 hover:border-blue-500';
    if (status === 'correct') {
      tileStyle =
        'bg-emerald-50 border-2 border-emerald-500 text-emerald-700 shadow-sm';
    } else if (status === 'incorrect') {
      tileStyle =
        'bg-rose-50 border-2 border-rose-500 text-rose-700 shadow-sm';
    } else if (isBlankFocused) {
      tileStyle =
        'bg-white border-2 border-blue-600 text-blue-700 ring-4 ring-blue-500/20 shadow-sm';
    }

    return (
      <button
        key={`blank-${index}-${shakeKey}`}
        type="button"
        onClick={onFocusBlank}
        aria-label="Ô trống cần điền số, nhấn để chọn và điền số"
        className={`relative flex items-center justify-center rounded-2xl font-extrabold tabular-nums transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          is3Terms
            ? 'w-14 h-14 text-2xl sm:w-18 sm:h-16 sm:text-3xl'
            : 'w-18 h-16 text-3xl sm:w-22 sm:h-20 sm:text-4xl'
        } ${tileStyle} ${status === 'incorrect' ? 'animate-gentle-shake' : ''}`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {userInput !== '' ? (
          <span>{userInput}</span>
        ) : (
          <span className="text-blue-400 font-bold">?</span>
        )}
      </button>
    );
  };

  const successMessages = [
    'Giỏi quá! Bé tính đúng rồi!',
    'Tuyệt vời! Chính xác luôn!',
    'Xuất sắc! Tiếp tục nào!',
  ];
  const praise =
    successMessages[(problem.result + problem.answer) % successMessages.length];
  const fullEquation = `${problem.terms.join(` ${opSymbol} `)} = ${problem.result}`;

  return (
    <div className="bg-white border-2 border-sky-100 rounded-3xl overflow-hidden shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-violet-400 to-amber-400" />
      <div className="p-4 sm:p-5">
        {/* Prompt & Quick Skip Row */}
        <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            {status === 'idle' &&
              (isBlankFocused
                ? 'Đang chọn ô trống — hãy bấm số bên dưới'
                : 'Chạm vào ô trống (?) rồi điền số')}
            {status === 'correct' && 'Hoan hô! Bé đã tìm đúng số'}
            {status === 'incorrect' &&
              (isTestMode
                ? 'Tiếc quá! Chưa chính xác ở câu này'
                : 'Chưa đúng rồi, bé thử tính lại nhé')}
          </p>

          {!isTestMode && (
            <button
              type="button"
              onClick={onNewProblem}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors active:scale-[0.98]"
              title="Đổi phép tính ngẫu nhiên khác"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Đổi bài</span>
            </button>
          )}
        </div>

        {/* Main Equation Display */}
        <div className="flex items-center justify-center py-2 sm:py-4">
          <div
            className={`flex items-center justify-center flex-nowrap ${
              is3Terms ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5 sm:gap-4'
            }`}
          >
            {problem.terms.map((term, idx) => (
              <React.Fragment key={`term-group-${idx}`}>
                {renderNumberTile(term, idx)}
                {idx < problem.terms.length - 1 && (
                  <span
                    className={`font-extrabold text-indigo-400 select-none ${
                      is3Terms ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl'
                    }`}
                    aria-hidden="true"
                  >
                    {opSymbol}
                  </span>
                )}
              </React.Fragment>
            ))}

            <span
              className={`font-extrabold text-indigo-400 select-none ${
                is3Terms ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl'
              }`}
              aria-hidden="true"
            >
              =
            </span>

            {renderNumberTile(problem.result, problem.terms.length)}
          </div>
        </div>

        {/* Semantic Feedback Banner */}
        <div className="mt-3 sm:mt-4 min-h-[44px] flex items-center justify-center">
          {status === 'correct' && (
            <div
              role="status"
              className="animate-pop-in inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {isTestMode ? `Chính xác! +1 điểm (${fullEquation})` : `${praise} (${fullEquation})`}
              </span>
            </div>
          )}

          {status === 'incorrect' && (
            <div
              role="alert"
              className="animate-pop-in inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                {isTestMode
                  ? `Chưa đúng rồi! Đáp án đúng là ${problem.answer}`
                  : `Số ${userInput} chưa khớp. Thử lại số khác nhé!`}
              </span>
            </div>
          )}

          {status === 'idle' && (
            <p className="text-xs text-slate-400 font-medium text-center">
              {problem.operation === 'add' ? 'Phép cộng' : 'Phép trừ'}{' '}
              {problem.termCount} số · Phạm vi {problem.range}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
