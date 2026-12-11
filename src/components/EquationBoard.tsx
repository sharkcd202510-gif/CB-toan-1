import React from 'react';
import { CheckCircle2, AlertCircle, RotateCw } from 'lucide-react';
import { CheckStatus, CompareSide, MathProblem } from '../types/math';
import { formatCompareSide } from '../utils/problemGenerator';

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
  const successMessages = [
    'Giỏi quá! Bé làm đúng rồi!',
    'Tuyệt vời! Chính xác luôn!',
    'Xuất sắc! Tiếp tục nào!',
  ];

  const getBlankTileClass = () => {
    if (status === 'correct') {
      return 'bg-emerald-50 border-2 border-emerald-500 text-emerald-700 shadow-sm';
    }
    if (status === 'incorrect') {
      return 'bg-rose-50 border-2 border-rose-500 text-rose-700 shadow-sm';
    }
    if (isBlankFocused) {
      return 'bg-white border-2 border-blue-600 text-blue-700 ring-4 ring-blue-500/20 shadow-sm';
    }
    return 'bg-gradient-to-b from-sky-50 to-blue-50 border-2 border-dashed border-blue-400 text-blue-700 hover:border-blue-500';
  };

  const renderComputeContent = () => {
    if (problem.kind !== 'compute') return null;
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
          } ${getBlankTileClass()} ${
            status === 'incorrect' ? 'animate-gentle-shake' : ''
          }`}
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

    const praise =
      successMessages[
        (problem.result + problem.answer) % successMessages.length
      ];
    const fullEquation = `${problem.terms.join(` ${opSymbol} `)} = ${problem.result}`;

    return {
      stage: (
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
      ),
      successText: isTestMode
        ? `Chính xác! +1 điểm (${fullEquation})`
        : `${praise} (${fullEquation})`,
      errorText: isTestMode
        ? `Chưa đúng rồi! Đáp án đúng là ${problem.answer}`
        : `Số ${userInput} chưa khớp. Thử lại số khác nhé!`,
      idleCaption: `${
        problem.operation === 'add' ? 'Phép cộng' : 'Phép trừ'
      } ${problem.termCount} số · Phạm vi ${problem.range}`,
    };
  };

  const renderCompareSideTiles = (
    side: CompareSide,
    variant: 'left' | 'right',
    totalNumbers: number
  ) => {
    const tilePalette =
      variant === 'left'
        ? 'bg-sky-50 border-sky-200 text-sky-950'
        : 'bg-violet-50 border-violet-200 text-violet-950';
    const opColorClass =
      variant === 'left' ? 'text-sky-500' : 'text-violet-500';

    const tileSize =
      totalNumbers >= 5
        ? 'w-11 h-12 text-xl sm:w-13 sm:h-14 sm:text-2xl'
        : totalNumbers === 4
        ? 'w-11 h-13 text-xl sm:w-14 sm:h-15 sm:text-2xl'
        : 'w-13 h-14 text-2xl sm:w-16 sm:h-16 sm:text-3xl';

    const opSize =
      totalNumbers >= 4 ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl';

    return (
      <div
        className={`inline-flex items-center flex-nowrap ${
          totalNumbers >= 4 ? 'gap-1 sm:gap-1.5' : 'gap-1.5 sm:gap-2'
        }`}
      >
        {side.terms.map((val, idx) => (
          <React.Fragment key={`${variant}-${idx}`}>
            <div
              className={`flex items-center justify-center rounded-2xl border-2 shadow-xs font-extrabold tabular-nums select-none ${tilePalette} ${tileSize}`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {val}
            </div>
            {idx < side.operators.length && (
              <span
                className={`font-extrabold select-none ${opColorClass} ${opSize}`}
                aria-hidden="true"
              >
                {side.operators[idx] === 'add' ? '+' : '-'}
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderCompareContent = () => {
    if (problem.kind !== 'compare') return null;

    const totalNumbers =
      problem.left.terms.length + problem.right.terms.length;
    const praise =
      successMessages[
        (problem.left.value + problem.right.value) % successMessages.length
      ];
    const fullExpression = `${formatCompareSide(problem.left)} ${
      problem.answer
    } ${formatCompareSide(problem.right)}`;

    const blankSize =
      totalNumbers >= 5
        ? 'w-12 h-12 text-2xl sm:w-14 sm:h-14 sm:text-3xl'
        : totalNumbers === 4
        ? 'w-12 h-13 text-2xl sm:w-15 sm:h-15 sm:text-3xl'
        : 'w-14 h-14 text-2xl sm:w-16 sm:h-16 sm:text-3xl';

    return {
      stage: (
        <div
          className={`flex flex-wrap items-center justify-center ${
            totalNumbers >= 4 ? 'gap-1.5 sm:gap-2.5' : 'gap-2 sm:gap-3'
          }`}
        >
          {renderCompareSideTiles(problem.left, 'left', totalNumbers)}

          <button
            key={`cmp-blank-${shakeKey}`}
            type="button"
            onClick={onFocusBlank}
            aria-label="Ô trống điền dấu so sánh nhỏ hơn, bằng, hoặc lớn hơn"
            className={`relative flex items-center justify-center rounded-2xl font-extrabold transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${blankSize} ${getBlankTileClass()} ${
              status === 'incorrect' ? 'animate-gentle-shake' : ''
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {userInput !== '' ? (
              <span>{userInput}</span>
            ) : (
              <span className="text-blue-400 font-bold">?</span>
            )}
          </button>

          {renderCompareSideTiles(problem.right, 'right', totalNumbers)}
        </div>
      ),
      successText: isTestMode
        ? `Chính xác! +1 điểm (${fullExpression})`
        : `${praise} (${fullExpression})`,
      errorText: isTestMode
        ? `Chưa đúng rồi! Đáp án đúng là dấu ${problem.answer}`
        : `Dấu ${userInput} chưa đúng. Bé chọn dấu khác nhé!`,
      idleCaption: `So sánh (<, >, =) · Phạm vi ${problem.range}`,
    };
  };

  const content =
    problem.kind === 'compute'
      ? renderComputeContent()!
      : renderCompareContent()!;

  const idlePrompt =
    problem.kind === 'compute'
      ? isBlankFocused
        ? 'Đang chọn ô trống — hãy bấm số bên dưới'
        : 'Chạm vào ô trống (?) rồi điền số'
      : 'Chọn dấu <, = hoặc > thích hợp vào ô trống';

  return (
    <div className="bg-white border-2 border-sky-100 rounded-3xl overflow-hidden shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-violet-400 to-amber-400" />
      <div className="p-4 sm:p-5">
        {/* Prompt & Quick Skip Row */}
        <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            {status === 'idle' && idlePrompt}
            {status === 'correct' &&
              (problem.kind === 'compute'
                ? 'Hoan hô! Bé đã tìm đúng số'
                : 'Hoan hô! Bé đã chọn đúng dấu')}
            {status === 'incorrect' &&
              (isTestMode
                ? 'Tiếc quá! Chưa chính xác ở câu này'
                : 'Chưa đúng rồi, bé thử lại nhé')}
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

        {/* Main Stage */}
        <div className="flex items-center justify-center py-2 sm:py-4">
          {content.stage}
        </div>

        {/* Semantic Feedback Banner */}
        <div className="mt-3 sm:mt-4 min-h-[44px] flex items-center justify-center">
          {status === 'correct' && (
            <div
              role="status"
              className="animate-pop-in inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold text-center"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{content.successText}</span>
            </div>
          )}

          {status === 'incorrect' && (
            <div
              role="alert"
              className="animate-pop-in inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold text-center"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{content.errorText}</span>
            </div>
          )}

          {status === 'idle' && (
            <p className="text-xs text-slate-400 font-medium text-center">
              {content.idleCaption}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
