import React from 'react';
import { Wifi, WifiOff, Loader2, Save, Cloud, AlertCircle } from 'lucide-react';

const SyncStatus = ({ status, isSaving = false }) => {
  const getStatusContent = () => {
    if (status === 'connecting') {
      return {
        icon: <Loader2 size={14} className="animate-spin" />,
        text: 'Холбогдож байна...',
        color: 'text-amber-500 bg-amber-50 border-amber-100'
      };
    }

    if (status === 'connected') {
      if (isSaving) {
        return {
          icon: <Save size={14} className="animate-pulse" />,
          text: 'Хадгалж байна...',
          color: 'text-blue-600 bg-blue-50 border-blue-100'
        };
      }
      return {
        icon: <Cloud size={14} />,
        text: 'Хадгалагдсан',
        color: 'text-emerald-600 bg-emerald-50 border-emerald-100'
      };
    }

    return {
      icon: <WifiOff size={14} />,
      text: 'Офлайн',
      color: 'text-rose-500 bg-rose-50 border-rose-100'
    };
  };

  const { icon, text, color } = getStatusContent();

  return (
    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all duration-300 font-medium ${color}`}>
      {icon}
      <span className="text-[11px] uppercase tracking-wider">{text}</span>
    </div>
  );
};

export default SyncStatus;