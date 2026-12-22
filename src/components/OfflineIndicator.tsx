import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide text-[#ffd873] border border-[#f5b82e]/45 shadow-[0_6px_18px_rgba(0,0,0,0.45)] pointer-events-none"
      style={{ backgroundColor: 'rgba(20, 26, 34, 0.92)' }}
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Playing from cache</span>
    </div>
  );
};
