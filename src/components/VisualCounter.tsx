import React, { useState, useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { MathProblem } from '../types/math';

interface VisualCounterProps {
  problem: MathProblem;
  isOpen: boolean;
  onToggle: () => void;
}

interface SlotItem {
  kind: 'known' | 'missing' | 'removed';
  colorClass: string;
}

const ADD_COLORS = [
  'bg-blue-500 border-blue-600 text-white',
  'bg-indigo-500 border-indigo-600 text-white',
  'bg-teal-500 border-teal-600 text-white',
];

export const VisualCounter: React.FC<VisualCounterProps> = ({
  problem,
  isOpen,
  onToggle,
}) => {
  const [countedIndices, setCountedIndices] = useState<number[]>([]);

  useEffect(() => {
    setCountedIndices([]);
  }, [problem.id]);

  const frameCapacity = problem.range === 10 ? 10 : 20;
  const rows = frameCapacity === 10 ? [0] : [0, 1];

  const renderCompareHelper = () => {
    if (problem.kind !== 'compare') return null;

    const renderBar = (
      label: string,
      value: number,
      fillClass: string,
      labelColor: string
    ) => (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className={labelColor}>{label}</span>
          <span className="text-slate-600 tabular-nums">{value} ô</span>
        </div>
        <div className="space-y-1">
          {rows.map((rowIdx) => {
            const rowStart = rowIdx * 10;
            return (
              <div
                key={`${label}-row-${rowIdx}`}
                className="grid grid-cols-10 gap-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/80"
              >
                {Array.from({ length: 10 }).map((_, colIdx) => {
                  const globalIdx = rowStart + colIdx;
                  const isFilled = globalIdx < value;
                  return (
                    <div
                      key={`${label}-${globalIdx}`}
                      className={`aspect-square rounded-lg border flex items-center justify-center text-[11px] font-bold tabular-nums select-none ${
                        isFilled
                          ? fillClass
                          : 'border-slate-200/70 bg-white/60 text-transparent'
                      }`}
                    >
                      {isFilled ? globalIdx + 1 : ''}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );

    return (
      <div className="mt-3 pt-3 border-t border-slate-100 space-y-3 animate-pop-in">
        {renderBar(
          'Vế trái',
          problem.left.value,
          'bg-sky-500 border-sky-600 text-white',
          'text-sky-700'
        )}
        {renderBar(
          'Vế phải',
          problem.right.value,
          'bg-violet-500 border-violet-600 text-white',
          'text-violet-700'
        )}
      </div>
    );
  };

  if (problem.kind === 'compare') {
    return (
      <div className="bg-white border-2 border-sky-100 rounded-3xl p-3.5 sm:p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">
              Bảng đếm so sánh 2 vế
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Xem vế nào có nhiều ô màu hơn để chọn dấu &lt;, =, &gt;
            </p>
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            {isOpen ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Ẩn</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Gợi ý</span>
              </>
            )}
          </button>
        </div>

        {isOpen && renderCompareHelper()}
      </div>
    );
  }

  const isBlankResult = problem.blankIndex === problem.terms.length;
  const slots: SlotItem[] = [];

  if (problem.operation === 'add') {
    problem.terms.forEach((val, idx) => {
      const isBlank = idx === problem.blankIndex;
      for (let i = 0; i < val; i++) {
        slots.push({
          kind: isBlank ? 'missing' : 'known',
          colorClass: ADD_COLORS[idx % ADD_COLORS.length],
        });
      }
    });
  } else {
    const isBlankMinuend = problem.blankIndex === 0;
    const isBlankSubtrahend =
      problem.blankIndex > 0 && problem.blankIndex < problem.terms.length;

    if (isBlankMinuend) {
      for (let i = 0; i < problem.result; i++) {
        slots.push({
          kind: 'known',
          colorClass: 'bg-blue-500 border-blue-600 text-white',
        });
      }
      for (let t = 1; t < problem.terms.length; t++) {
        for (let i = 0; i < problem.terms[t]; i++) {
          slots.push({
            kind: 'removed',
            colorClass: 'bg-rose-100 border-rose-300 text-rose-700',
          });
        }
      }
    } else if (isBlankSubtrahend) {
      for (let i = 0; i < problem.result; i++) {
        slots.push({
          kind: 'known',
          colorClass: 'bg-blue-500 border-blue-600 text-white',
        });
      }
      for (let t = 1; t < problem.terms.length; t++) {
        const isTargetBlank = t === problem.blankIndex;
        for (let i = 0; i < problem.terms[t]; i++) {
          slots.push({
            kind: isTargetBlank ? 'missing' : 'removed',
            colorClass: 'bg-rose-100 border-rose-300 text-rose-700',
          });
        }
      }
    } else {
      for (let i = 0; i < problem.result; i++) {
        slots.push({
          kind: 'known',
          colorClass: 'bg-blue-500 border-blue-600 text-white',
        });
      }
      for (let t = 1; t < problem.terms.length; t++) {
        for (let i = 0; i < problem.terms[t]; i++) {
          slots.push({
            kind: 'removed',
            colorClass: 'bg-rose-100 border-rose-300 text-rose-700',
          });
        }
      }
    }
  }

  const toggleCountSlot = (slotIdx: number) => {
    setCountedIndices((prev) =>
      prev.includes(slotIdx) ? prev.filter((i) => i !== slotIdx) : [...prev, slotIdx]
    );
  };

  let helperSubtitle = '';
  if (problem.operation === 'add') {
    helperSubtitle = isBlankResult
      ? 'Đếm tất cả các ô màu để tìm tổng'
      : `Chạm các ô nét đứt để đếm thêm cho đủ ${problem.result}`;
  } else {
    if (problem.blankIndex === 0) {
      helperSubtitle = 'Đếm cả ô xanh còn lại và ô hồng bị bớt để tìm số ban đầu';
    } else if (isBlankResult) {
      helperSubtitle = 'Đếm các ô màu xanh còn lại sau khi gạch bớt ô màu hồng';
    } else {
      helperSubtitle = `Chạm các ô nét đứt để đếm số ô cần bớt đi từ ${problem.terms[0]}`;
    }
  }

  const hasMissingSlots = slots.some((s) => s.kind === 'missing');

  return (
    <div className="bg-white border-2 border-sky-100 rounded-3xl p-3.5 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            Bảng đếm hình minh họa
          </h2>
          <p className="text-xs text-slate-500 truncate">{helperSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {isOpen ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Ẩn</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Gợi ý</span>
            </>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5 animate-pop-in">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-600">
            {problem.operation === 'add' ? (
              problem.terms.map((val, idx) => {
                if (idx === problem.blankIndex) return null;
                return (
                  <div key={`leg-${idx}`} className="inline-flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-xs inline-block ${
                        idx === 0
                          ? 'bg-blue-500'
                          : idx === 1
                          ? 'bg-indigo-500'
                          : 'bg-teal-500'
                      }`}
                    />
                    <span>Số {val}</span>
                  </div>
                );
              })
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
                  <span>Còn lại ({problem.result})</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-200 border border-rose-300 inline-block" />
                  <span>Bớt đi</span>
                </div>
              </>
            )}

            {hasMissingSlots && (
              <div className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs border-2 border-dashed border-amber-500 bg-amber-50 inline-block" />
                <span>
                  Ô cần đếm ({countedIndices.length > 0 ? `đã đếm ${countedIndices.length}` : 'chạm để đếm'})
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            {rows.map((rowIdx) => {
              const rowStart = rowIdx * 10;
              return (
                <div
                  key={`row-${rowIdx}`}
                  className="grid grid-cols-10 gap-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/80"
                >
                  {Array.from({ length: 10 }).map((_, colIdx) => {
                    const globalIdx = rowStart + colIdx;
                    const slot = slots[globalIdx];

                    if (!slot) {
                      return (
                        <div
                          key={`empty-${globalIdx}`}
                          className="aspect-square rounded-lg border border-slate-200/70 bg-white/60"
                          aria-hidden="true"
                        />
                      );
                    }

                    if (slot.kind === 'known') {
                      return (
                        <div
                          key={`known-${globalIdx}`}
                          className={`aspect-square rounded-lg border flex items-center justify-center text-[11px] font-bold tabular-nums select-none ${slot.colorClass}`}
                        >
                          {globalIdx + 1}
                        </div>
                      );
                    }

                    if (slot.kind === 'removed') {
                      return (
                        <div
                          key={`removed-${globalIdx}`}
                          className={`aspect-square rounded-lg border flex items-center justify-center text-[11px] font-bold tabular-nums select-none line-through opacity-85 ${slot.colorClass}`}
                        >
                          {globalIdx + 1}
                        </div>
                      );
                    }

                    const countOrder = countedIndices.indexOf(globalIdx);
                    const isCounted = countOrder !== -1;

                    return (
                      <button
                        key={`missing-${globalIdx}`}
                        type="button"
                        onClick={() => toggleCountSlot(globalIdx)}
                        aria-label={`Ô cần đếm ${globalIdx + 1}`}
                        className={`aspect-square rounded-lg border-2 flex items-center justify-center text-xs font-extrabold tabular-nums transition-all cursor-pointer select-none ${
                          isCounted
                            ? 'bg-amber-400 border-amber-600 text-amber-950 scale-105'
                            : 'bg-amber-50 border-dashed border-amber-400 text-amber-700 hover:bg-amber-100'
                        }`}
                      >
                        {isCounted ? countOrder + 1 : ''}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
