import React from 'react';
import { Play, RotateCcw, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        role="dialog"
        aria-label="Match paused"
        className="pointer-events-auto w-full max-w-sm bg-[#0a1019]/98 border border-white/15 rounded-xl p-6 text-center shadow-2xl"
      >
        <h2 className="font-broadcast text-3xl font-bold text-slate-50">MATCH PAUSED</h2>
        <p className="text-xs text-slate-400 mt-1">Simulation and stadium audio are paused.</p>

        <div className="flex flex-col gap-2.5 mt-5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-semibold text-sm py-2.5 rounded-lg cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Match
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 bg-[#162235] hover:bg-[#1f304a] border border-white/12 text-slate-100 font-medium text-sm py-2.5 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Match
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex items-center justify-center gap-2 bg-transparent hover:bg-white/8 border border-white/12 text-slate-300 font-medium text-sm py-2.5 rounded-lg cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
