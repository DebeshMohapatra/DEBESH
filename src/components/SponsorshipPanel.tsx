import React from 'react';
import { Award, Check, IndianRupee } from 'lucide-react';
import { formatRupeesFromLakhs } from '../game/formatters';
import { getTotalSponsorPurseLakhs, SPONSOR_CATALOG } from '../game/manager';
import { SponsorDeal } from '../game/types';

interface SponsorshipPanelProps {
  sponsors: Record<'title' | 'kit' | 'partner', SponsorDeal>;
  onSelectSponsor: (deal: SponsorDeal) => void;
  liveEarningsLakhs?: number;
  onClose?: () => void;
  isModal?: boolean;
}

const SLOTS: { key: 'title' | 'kit' | 'partner'; label: string }[] = [
  { key: 'title', label: 'Title Sponsor · Jersey Front' },
  { key: 'kit', label: 'Official Kit & Gear' },
  { key: 'partner', label: 'Broadcast & Hydration Partner' },
];

export const SponsorshipPanel: React.FC<SponsorshipPanelProps> = ({
  sponsors,
  onSelectSponsor,
  liveEarningsLakhs = 0,
  onClose,
  isModal = false,
}) => {
  const totalBaseLakhs = getTotalSponsorPurseLakhs(sponsors);

  const inner = (
    <div className={isModal ? 'bg-[#0b121e] border border-slate-700 w-full max-w-3xl max-h-[88vh] flex flex-col' : 'space-y-4'}>
      {isModal && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#080e18]">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#e2a83b]" />
            <div>
              <h2 className="font-display font-bold uppercase tracking-wider text-xl text-white leading-none">
                Team Sponsorship Deals
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Upfront Rupees boost your IPL Auction purse and earn live match bonuses
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-slate-600 text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
          )}
        </div>
      )}

      <div className={isModal ? 'p-4 overflow-y-auto space-y-3.5' : 'space-y-3.5'}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <div className="bg-[#0e1726] border border-slate-700/80 p-2.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Auction Purse Boost
            </div>
            <div className="font-display font-extrabold text-xl text-[#e2a83b] tabular-nums mt-0.5 flex items-center gap-1">
              <IndianRupee className="w-4 h-4 shrink-0" />
              <span>{formatRupeesFromLakhs(totalBaseLakhs).replace('₹', '')}</span>
            </div>
          </div>
          <div className="bg-[#0e1726] border border-slate-700/80 p-2.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Per Six / Wicket Bonus
            </div>
            <div className="font-mono font-bold text-xs text-white tabular-nums mt-1.5">
              +{formatRupeesFromLakhs(
                sponsors.title.bonusPerSixLakhs +
                  sponsors.kit.bonusPerSixLakhs +
                  sponsors.partner.bonusPerSixLakhs
              )}{' '}
              / +
              {formatRupeesFromLakhs(
                sponsors.title.bonusPerWicketLakhs +
                  sponsors.kit.bonusPerWicketLakhs +
                  sponsors.partner.bonusPerWicketLakhs
              )}
            </div>
          </div>
          <div className="bg-[#0e1726] border border-slate-700/80 p-2.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Live Match Bonus Earned
            </div>
            <div className="font-display font-extrabold text-xl text-emerald-400 tabular-nums mt-0.5">
              {formatRupeesFromLakhs(liveEarningsLakhs)}
            </div>
          </div>
        </div>

        {SLOTS.map(({ key, label }) => {
          const deals = SPONSOR_CATALOG.filter((d) => d.slot === key);
          return (
            <div key={key}>
              <h3 className="font-display font-bold uppercase tracking-widest text-[11px] text-slate-400 mb-1.5">
                {label}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {deals.map((deal) => {
                  const active = sponsors[key].id === deal.id;
                  return (
                    <button
                      key={deal.id}
                      onClick={() => onSelectSponsor(deal)}
                      className={`text-left p-2.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#172133] border-[#e2a83b]'
                          : 'bg-[#0d1522] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-display font-extrabold uppercase tracking-wide text-sm leading-tight"
                          style={{ color: active ? '#e2a83b' : '#f8fafc' }}
                        >
                          {deal.name}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#e2a83b] shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{deal.tagline}</p>
                      <div className="mt-2 pt-1.5 border-t border-slate-800 space-y-0.5 text-[10px] font-mono tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Base</span>
                          <span className="text-emerald-400 font-bold">
                            {formatRupeesFromLakhs(deal.basePayoutLakhs)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">6 / Wkt</span>
                          <span>
                            +{deal.bonusPerSixLakhs}L / +{deal.bonusPerWicketLakhs}L
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">Win Bonus</span>
                          <span>+{formatRupeesFromLakhs(deal.bonusPerWinLakhs)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!isModal) return inner;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      {inner}
    </div>
  );
};
