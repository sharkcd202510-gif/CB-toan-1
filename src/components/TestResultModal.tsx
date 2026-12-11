import React from 'react';
import { Award, Check, RotateCcw, X } from 'lucide-react';
import { TestResultRecord } from '../types/math';

interface TestResultModalProps {
  result: TestResultRecord | null;
  onRetake: () => void;
  onExitToPractice: () => void;
}

export const TestResultModal: React.FC<TestResultModalProps> = ({
  result,
  onRetake,
  onExitToPractice,
}) => {
  if (!result) return null;

  const { studentName, score, totalQuestions, summaryLabel, logs } = result;

  let praise = 'Bé cố gắng luyện thêm nhé!';
  let accentClass = 'from-amber-400 to-orange-500';
  if (score >= 9) {
    praise = 'Xuất sắc! Bé làm bài siêu giỏi luôn!';
    accentClass = 'from-emerald-400 to-teal-500';
  } else if (score >= 7) {
    praise = 'Giỏi lắm! Bé nắm bài rất vững!';
    accentClass = 'from-sky-400 to-indigo-500';
  } else if (score >= 5) {
    praise = 'Khá tốt! Luyện thêm chút nữa sẽ đạt 10 điểm!';
    accentClass = 'from-violet-400 to-indigo-500';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-result-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-pop-in max-h-[90dvh] flex flex-col">
        {/* Top celebratory header */}
        <div
          className={`bg-gradient-to-r ${accentClass} px-5 py-5 text-white text-center relative`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs mx-auto flex items-center justify-center mb-2.5">
            <Award className="w-8 h-8 text-white" />
          </div>
          <h2
            id="test-result-title"
            className="text-xl sm:text-2xl font-extrabold leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {studentName} đạt {score} điểm/{totalQuestions}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-white/90 mt-1">
            {praise}
          </p>
        </div>

        {/* Summary & Breakdown */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          <div className="text-xs font-semibold text-slate-500 text-center">
            {summaryLabel} · Đã lưu kết quả vào mục Bài vừa làm
          </div>

          {logs && logs.length > 0 && (
            <ul className="divide-y divide-slate-100 bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-1">
              {logs.map((item) => (
                <li
                  key={item.questionNumber}
                  className="py-2 flex items-center justify-between gap-2 text-xs sm:text-sm tabular-nums"
                >
                  <span className="font-bold text-slate-800">
                    Câu {item.questionNumber}: {item.equationDisplay}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold shrink-0 ${
                      item.isCorrect ? 'text-emerald-700' : 'text-rose-600'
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

        {/* Actions */}
        <div className="px-5 py-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 bg-white">
          <button
            type="button"
            onClick={onExitToPractice}
            className="min-h-[48px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors"
          >
            Luyện tập tiếp
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="min-h-[48px] rounded-2xl bg-violet-600 hover:bg-violet-700 border-b-4 border-violet-800 active:border-b active:translate-y-[2px] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Thi lại 10 câu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
