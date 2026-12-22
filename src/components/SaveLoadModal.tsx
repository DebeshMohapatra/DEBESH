import React, { useMemo, useState } from 'react';
import { FolderOpen, PlusCircle, Save, Trash2, X } from 'lucide-react';
import {
  deleteCareerSlot,
  listSaveSlots,
  SaveSlotMeta,
} from '../game/saveManager';

interface SaveLoadModalProps {
  activeSlotId: number;
  onSaveToSlot: (slotId: number) => void;
  onLoadSlot: (slotId: number) => void;
  onNewCareer: (slotId: number) => void;
  onClose: () => void;
}

const STAGE_LABEL: Record<string, string> = {
  FRANCHISE_SETUP: 'Franchise Setup',
  AUCTION: 'Mega Auction',
  SQUAD_BUILDING: 'Squad Building',
  CONTRACT_FINALISATION: 'Contract Review',
  TEAM_REGISTRATION: 'Registration',
  PRE_SEASON: 'Pre-Season Camp',
  MATCH_UNLOCKED: 'Season Active',
};

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  activeSlotId,
  onSaveToSlot,
  onLoadSlot,
  onNewCareer,
  onClose,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const slots: SaveSlotMeta[] = useMemo(() => {
    void refreshTick;
    return listSaveSlots();
  }, [refreshTick]);

  const handleSave = (slotId: number) => {
    onSaveToSlot(slotId);
    setStatusMsg(`Saved current career to Slot ${slotId}.`);
    setRefreshTick((t) => t + 1);
  };

  const handleDelete = (slotId: number) => {
    deleteCareerSlot(slotId);
    setStatusMsg(`Deleted Slot ${slotId}.`);
    setRefreshTick((t) => t + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Career Save Slots"
    >
      <div className="w-full max-w-2xl bg-[#0a1019] border border-white/15 rounded-xl p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e2a83b]">
              Persistent Career Storage
            </p>
            <h2 className="font-broadcast text-2xl font-bold text-slate-50">
              Save &amp; Load Career Slots
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save modal"
            className="p-2 rounded-lg bg-[#121c2c] hover:bg-[#1a283d] border border-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {statusMsg && (
          <div className="mb-3 px-3 py-2 rounded bg-emerald-950/60 border border-emerald-500/35 text-xs text-emerald-200">
            {statusMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {slots.map((slot) => {
            const isCurrent = slot.slotId === activeSlotId;
            return (
              <div
                key={slot.slotId}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 ${
                  isCurrent
                    ? 'bg-[#121d2e] border-[#e2a83b]/55'
                    : 'bg-[#0e1726] border-white/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#e2a83b]">
                      SLOT {slot.slotId}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#e2a83b]/20 text-[#e2a83b] px-1.5 py-0.5 rounded">
                        Active
                      </span>
                    )}
                  </div>
                  {slot.exists ? (
                    <div className="mt-1">
                      <div className="text-sm font-bold text-slate-100 truncate">
                        {slot.franchiseName} · Season {slot.season}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        Manager: {slot.managerName} · {STAGE_LABEL[slot.stage ?? ''] ?? slot.stage} · Saved{' '}
                        {slot.lastSavedIso ? new Date(slot.lastSavedIso).toLocaleString('en-IN') : '—'}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 mt-1">Empty save slot</div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSave(slot.slotId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save
                  </button>
                  {slot.exists ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onLoadSlot(slot.slotId);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-slate-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#38bdf8]" />
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.slotId)}
                        aria-label={`Delete slot ${slot.slotId}`}
                        className="p-1.5 rounded bg-[#231418] hover:bg-[#3a1a22] border border-red-500/30 text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onNewCareer(slot.slotId);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-slate-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                      New
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
