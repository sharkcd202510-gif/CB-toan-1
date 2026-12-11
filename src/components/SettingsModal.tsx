import React, { useEffect, useRef, useState } from 'react';
import { Check, ClipboardCheck, Play, X } from 'lucide-react';
import {
  AppSettings,
  OperationMode,
  RangeLimit,
  TermCount,
} from '../types/math';
import { sanitizeBlankIndices } from '../utils/problemGenerator';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  defaultStudentName?: string;
  onClose: () => void;
  onApply: (nextSettings: AppSettings) => void;
  onStartTest: (studentName: string, nextSettings: AppSettings) => void;
}

const SLOT_LETTERS = ['a', 'b', 'c', 'd'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  defaultStudentName = '',
  onClose,
  onApply,
  onStartTest,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [studentName, setStudentName] = useState<string>(defaultStudentName);
  const [nameError, setNameError] = useState<string>('');
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft({
        ...settings,
        allowedBlankIndices: sanitizeBlankIndices(
          settings.allowedBlankIndices,
          settings.termCount
        ),
      });
      setStudentName(defaultStudentName);
      setNameError('');
    }
  }, [isOpen, settings, defaultStudentName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const opSymbol =
    draft.operationMode === 'add'
      ? '+'
      : draft.operationMode === 'sub'
      ? '-'
      : '±';

  const totalSlots = draft.termCount + 1;

  const handleTermCountChange = (nextCount: TermCount) => {
    setDraft((prev) => {
      const sanitized = sanitizeBlankIndices(prev.allowedBlankIndices, nextCount);
      return {
        ...prev,
        termCount: nextCount,
        allowedBlankIndices: sanitized,
      };
    });
  };

  const toggleSlot = (idx: number) => {
    setDraft((prev) => {
      const exists = prev.allowedBlankIndices.includes(idx);
      if (exists) {
        if (prev.allowedBlankIndices.length <= 1) {
          return prev;
        }
        return {
          ...prev,
          allowedBlankIndices: prev.allowedBlankIndices.filter((i) => i !== idx),
        };
      }
      return {
        ...prev,
        allowedBlankIndices: [...prev.allowedBlankIndices, idx].sort(
          (a, b) => a - b
        ),
      };
    });
  };

  const setPresetOperands = () => {
    const indices = draft.termCount === 2 ? [0, 1] : [0, 1, 2];
    setDraft((prev) => ({ ...prev, allowedBlankIndices: indices }));
  };

  const setPresetResultOnly = () => {
    setDraft((prev) => ({
      ...prev,
      allowedBlankIndices: [draft.termCount],
    }));
  };

  const setPresetAll = () => {
    const indices = draft.termCount === 2 ? [0, 1, 2] : [0, 1, 2, 3];
    setDraft((prev) => ({ ...prev, allowedBlankIndices: indices }));
  };

  const activeLabels = draft.allowedBlankIndices.map((idx) =>
    idx === draft.termCount ? 'kết quả (d)' : SLOT_LETTERS[idx]
  );

  const blankSummaryText =
    draft.allowedBlankIndices.length === 1
      ? `Ô trống (?) luôn ở vị trí ${activeLabels[0]}`
      : `Ngẫu nhiên 1 ô trống trong các ô: ${activeLabels.join(', ')}`;

  const getCleanDraft = (): AppSettings => ({
    ...draft,
    allowedBlankIndices: sanitizeBlankIndices(
      draft.allowedBlankIndices,
      draft.termCount
    ),
  });

  const handleSavePractice = () => {
    onApply(getCleanDraft());
    onClose();
  };

  const handleLaunchTest = () => {
    const trimmed = studentName.trim();
    if (!trimmed) {
      setNameError('Vui lòng nhập tên học sinh trước khi kiểm tra nhé!');
      nameInputRef.current?.focus();
      return;
    }
    onStartTest(trimmed, getCleanDraft());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-sky-200 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-violet-400 to-amber-400 shrink-0" />

        {/* Drag handle for mobile portrait feel */}
        <div className="sm:hidden pt-2 pb-0.5 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <h2
            id="settings-title"
            className="text-lg font-extrabold text-slate-900"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Cài đặt & Kiểm tra
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Options */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Mục Kiểm tra 10 câu */}
          <div className="bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-violet-950">
                  Chế độ Kiểm tra (10 câu)
                </h3>
                <p className="text-xs text-violet-700 font-medium">
                  Nhập tên bé và làm bài kiểm tra 10 câu theo cài đặt bên dưới
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="student-name-input"
                className="block text-xs font-bold text-violet-900 mb-1.5"
              >
                Tên học sinh
              </label>
              <input
                ref={nameInputRef}
                id="student-name-input"
                type="text"
                maxLength={30}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="Ví dụ: Bé An hoặc A"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-violet-200 focus:border-violet-500 focus:outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium"
              />
              {nameError && (
                <p className="mt-1.5 text-xs font-bold text-rose-600">
                  {nameError}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleLaunchTest}
              className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-700 border-b-4 border-violet-800 active:border-b active:translate-y-[2px] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Bắt đầu kiểm tra (10 câu)</span>
            </button>
          </div>

          {/* 1. Phép tính */}
          <div>
            <div className="text-xs font-bold text-slate-500 mb-2">
              Phép tính
            </div>
            <div className="grid grid-cols-3 gap-1.5 bg-sky-50 border border-sky-100 p-1 rounded-2xl">
              {(
                [
                  { value: 'add', label: 'Cộng (+)' },
                  { value: 'sub', label: 'Trừ (-)' },
                  { value: 'mixed', label: 'Cộng & Trừ' },
                ] as { value: OperationMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, operationMode: item.value }))
                  }
                  className={`min-h-[44px] px-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                    draft.operationMode === item.value
                      ? 'bg-white text-sky-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Phạm vi số */}
          <div>
            <div className="text-xs font-bold text-slate-500 mb-2">
              Phạm vi số
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-sky-50 border border-sky-100 p-1 rounded-2xl">
              {([10, 20] as RangeLimit[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, range: val }))}
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                    draft.range === val
                      ? 'bg-white text-sky-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Trong phạm vi {val}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Số lượng số */}
          <div>
            <div className="text-xs font-bold text-slate-500 mb-2">
              Số lượng số trong phép tính
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-sky-50 border border-sky-100 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => handleTermCountChange(2)}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                  draft.termCount === 2
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2 số (a {opSymbol} b = d)
              </button>
              <button
                type="button"
                onClick={() => handleTermCountChange(3)}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                  draft.termCount === 3
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3 số (a {opSymbol} b {opSymbol} c = d)
              </button>
            </div>
          </div>

          {/* 4. Chọn vị trí ô trống trực quan */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="text-xs font-bold text-amber-950">
                Chọn ô nào là ô trống (?)
              </div>
              <span className="text-xs text-amber-800">Chạm vào ô để bật/tắt</span>
            </div>

            <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 py-3.5">
              {Array.from({ length: totalSlots }).map((_, idx) => {
                const isSelected = draft.allowedBlankIndices.includes(idx);
                const isResultSlot = idx === draft.termCount;
                const letter = isResultSlot ? 'd' : SLOT_LETTERS[idx];

                return (
                  <React.Fragment key={`slot-${idx}`}>
                    <button
                      type="button"
                      onClick={() => toggleSlot(idx)}
                      aria-pressed={isSelected}
                      aria-label={`Chọn vị trí ${letter} làm ô trống`}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer select-none ${
                        isSelected
                          ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                          : 'bg-white border-amber-200 text-slate-700 hover:border-amber-300'
                      }`}
                    >
                      <span
                        className="text-xl sm:text-2xl font-extrabold leading-none"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {isSelected ? '?' : letter}
                      </span>
                      <span
                        className={`text-[10px] font-bold mt-1 ${
                          isSelected ? 'text-sky-100' : 'text-slate-400'
                        }`}
                      >
                        {isSelected ? 'Ô trống' : `Số ${letter}`}
                      </span>
                    </button>

                    {idx < draft.termCount - 1 && (
                      <span className="text-lg sm:text-xl font-extrabold text-amber-500 select-none">
                        {opSymbol}
                      </span>
                    )}
                    {idx === draft.termCount - 1 && (
                      <span className="text-lg sm:text-xl font-extrabold text-amber-500 select-none">
                        =
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-2.5">
              <button
                type="button"
                onClick={setPresetOperands}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-white border border-amber-200 hover:bg-amber-100/60 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
              >
                Tìm số đầu/giữa
              </button>
              <button
                type="button"
                onClick={setPresetResultOnly}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-white border border-amber-200 hover:bg-amber-100/60 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
              >
                Chỉ tìm kết quả (d)
              </button>
              <button
                type="button"
                onClick={setPresetAll}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-white border border-amber-200 hover:bg-amber-100/60 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
              >
                Ngẫu nhiên mọi ô
              </button>
            </div>

            <p className="text-xs font-medium text-amber-900 text-center">
              {blankSummaryText}
            </p>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={handleSavePractice}
            className="w-full h-12 rounded-2xl bg-sky-600 hover:bg-sky-700 border-b-4 border-sky-800 active:border-b active:translate-y-[3px] text-white text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition-all"
          >
            <Check className="w-5 h-5 stroke-[2.75]" />
            <span>Áp dụng & Luyện tập tự do</span>
          </button>
        </div>
      </div>
    </div>
  );
};
