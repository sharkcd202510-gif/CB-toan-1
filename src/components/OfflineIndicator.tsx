import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] inline-flex items-center gap-2 rounded-2xl bg-amber-600 text-white px-3.5 py-2 text-xs font-bold shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span className="whitespace-nowrap truncate">
        Đang chạy ngoại tuyến · Không cần mạng vẫn học bình thường
      </span>
    </div>
  );
};
