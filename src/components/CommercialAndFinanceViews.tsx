import React from 'react';
import {
  Building2,
  CheckCircle2,
  Handshake,
  Shirt,
  ShoppingBag,
  Ticket,
  Tv,
  Wallet,
} from 'lucide-react';
import { SPONSOR_DEAL_CATALOG, SPONSOR_SLOT_META } from '../game/careerData';
import { computeProjectedMatchTicketLakhs } from '../game/careerEngine';
import { CareerState, KitDesign } from '../game/careerTypes';
import { getStadiumById } from '../game/data';
import { formatIndianNumber, formatRupeesFromLakhs } from '../game/formatters';

/* ── FINANCE & CENTRAL LEDGER ────────────────────────────────────────────── */

export const FinanceLedgerView: React.FC<{ career: CareerState }> = ({ career }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div className="text-[11px] text-slate-400">Operating Cash Balance</div>
        <div className="font-broadcast text-3xl font-bold text-emerald-300 mt-1">
          {formatRupeesFromLakhs(career.franchise.operatingBudgetLakhs)}
        </div>
      </div>
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div className="text-[11px] text-slate-400">Auction Purse Left</div>
        <div className="font-broadcast text-3xl font-bold text-[#e2a83b] mt-1">
          {formatRupeesFromLakhs(career.franchise.auctionBudgetLakhs)}
        </div>
      </div>
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div className="text-[11px] text-slate-400">Total Ledger Income</div>
        <div className="font-broadcast text-3xl font-bold text-sky-300 mt-1">
          {formatRupeesFromLakhs(career.ledger.totalIncomeLakhs)}
        </div>
      </div>
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div className="text-[11px] text-slate-400">Total Ledger Expense</div>
        <div className="font-broadcast text-3xl font-bold text-red-300 mt-1">
          {formatRupeesFromLakhs(career.ledger.totalExpenseLakhs)}
        </div>
      </div>
    </div>

    <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#e2a83b]" />
          <h3 className="font-broadcast text-xl font-bold text-slate-50">
            Central Idempotent Ledger ({career.ledger.entries.length} Entries)
          </h3>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums">
          Net: {formatRupeesFromLakhs(career.ledger.netBalanceLakhs)}
        </span>
      </div>
      <table className="w-full text-xs text-left min-w-[680px]">
        <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
          <tr>
            <th className="p-2.5">Date</th>
            <th className="p-2.5">Category</th>
            <th className="p-2.5">Description</th>
            <th className="p-2.5 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 tabular-nums">
          {career.ledger.entries.map((entry) => (
            <tr key={entry.id} className="hover:bg-white/[0.03]">
              <td className="p-2.5 font-mono text-slate-400 whitespace-nowrap">{entry.dateIso}</td>
              <td className="p-2.5">
                <span className="px-2 py-0.5 rounded bg-[#162338] text-slate-200 text-[10px] font-semibold uppercase">
                  {entry.category}
                </span>
              </td>
              <td className="p-2.5 text-slate-200">{entry.description}</td>
              <td
                className={`p-2.5 text-right font-mono font-bold whitespace-nowrap ${
                  entry.amountLakhs >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {entry.amountLakhs >= 0 ? '+' : '−'}
                {formatRupeesFromLakhs(Math.abs(entry.amountLakhs))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

/* ── 9-SLOT SPONSORSHIPS ─────────────────────────────────────────────────── */

export const SponsorshipView: React.FC<{
  career: CareerState;
  onSignSponsor: (dealId: string) => void;
}> = ({ career, onSignSponsor }) => (
  <div className="space-y-4">
    <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="font-broadcast text-2xl font-bold text-slate-50">
          Franchise Sponsorship Portfolio (9 Slots)
        </h3>
        <p className="text-xs text-slate-400">
          Required for registration: <strong className="text-[#e2a83b]">Main Jersey Front</strong> &amp;{' '}
          <strong className="text-[#e2a83b]">Kit Manufacturer</strong>. Signed revenue posts instantly to the ledger.
        </p>
      </div>
      <div className="text-right tabular-nums">
        <div className="text-[11px] text-slate-400">Active Annual Value</div>
        <div className="font-mono text-lg font-bold text-emerald-300">
          {formatRupeesFromLakhs(
            Object.values(career.sponsors).reduce((a, s) => a + (s?.annualFeeLakhs ?? 0), 0)
          )}
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
      {SPONSOR_SLOT_META.map((slotMeta) => {
        const active = career.sponsors[slotMeta.key];
        const options = SPONSOR_DEAL_CATALOG.filter((d) => d.slot === slotMeta.key);
        return (
          <div
            key={slotMeta.key}
            className={`rounded-xl border p-4 space-y-3 ${
              active ? 'bg-[#0e1918] border-emerald-500/35' : 'bg-[#0a1019] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Handshake className="w-4 h-4 text-[#e2a83b]" />
                <h4 className="text-sm font-bold text-slate-100">{slotMeta.label}</h4>
              </div>
              {active ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {active.name}
                </span>
              ) : slotMeta.requiredForSetup ? (
                <span className="text-[10px] font-bold uppercase text-amber-300 bg-amber-950/60 border border-amber-500/35 px-2 py-0.5 rounded">
                  Required
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 uppercase">Optional</span>
              )}
            </div>

            <div className="space-y-2">
              {options.map((deal) => {
                const isSigned = active?.id === deal.id;
                return (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#111b2a] border border-white/10 p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: deal.accentColor }}
                        />
                        <span className="text-xs font-bold text-slate-100 truncate">{deal.name}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {formatRupeesFromLakhs(deal.annualFeeLakhs)}/yr · +₹{deal.bonusPerSixLakhs}L/6 · +₹
                        {deal.bonusPerWicketLakhs}L/W · +₹{deal.bonusPerWinLakhs}L/Win
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`sign-sponsor-${deal.id}`}
                      disabled={isSigned}
                      onClick={() => onSignSponsor(deal.id)}
                      className={`px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                        isSigned
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/35'
                          : 'bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14]'
                      }`}
                    >
                      {isSigned ? 'Signed' : 'Sign Deal'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/* ── PLAYER COMMERCIALS ──────────────────────────────────────────────────── */

export const PlayerCommercialsView: React.FC<{ career: CareerState }> = ({ career }) => {
  const players = (career.rosterIds.length > 0 ? career.rosterIds : career.playerPool.slice(0, 12).map((p) => p.id))
    .map((id) => career.playerPool.find((p) => p.id === id))
    .filter(Boolean);

  return (
    <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
      <div className="px-4 py-3 border-b border-white/10">
        <h3 className="font-broadcast text-xl font-bold text-slate-50">
          Player Endorsements &amp; Commercial Marketability
        </h3>
        <p className="text-xs text-slate-400">
          High-clutch stars attract richer personal endorsements, stronger jersey sales, and higher franchise brand equity.
        </p>
      </div>
      <table className="w-full text-xs text-left min-w-[700px]">
        <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
          <tr>
            <th className="p-2.5">Player</th>
            <th className="p-2.5 text-right">Marketability</th>
            <th className="p-2.5 text-right">Endorsements / Yr</th>
            <th className="p-2.5 text-right">Est. Net Worth</th>
            <th className="p-2.5">Agent</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 tabular-nums">
          {players.map((p) => {
            if (!p) return null;
            const m = career.playerMeta[p.id];
            return (
              <tr key={p.id} className="hover:bg-white/[0.03]">
                <td className="p-2.5 font-semibold text-slate-100">{p.name}</td>
                <td className="p-2.5 text-right font-mono font-bold text-[#e2a83b]">
                  {m.commercialMarketability} / 100
                </td>
                <td className="p-2.5 text-right font-mono text-emerald-300">
                  {formatRupeesFromLakhs(m.personalEndorsementLakhs)}
                </td>
                <td className="p-2.5 text-right font-mono text-sky-300">
                  {formatRupeesFromLakhs(m.personalWealthLakhs)}
                </td>
                <td className="p-2.5 text-slate-400">{m.agentName}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/* ── KIT ROOM (LIVE 3D-SYNCED JERSEY PREVIEW) ────────────────────────────── */

export const KitRoomView: React.FC<{
  career: CareerState;
  onUpdateKit: (patch: Partial<KitDesign>) => void;
}> = ({ career, onUpdateKit }) => {
  const { kit } = career.franchise;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-6 flex flex-col items-center justify-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e2a83b] mb-4">
          Live Match Kit Preview · Synced to 3D Stadium Engine
        </p>
        <svg viewBox="0 0 240 260" className="w-60 h-64 drop-shadow-xl" aria-label="Franchise Jersey Preview">
          {/* Torso */}
          <path
            d="M65 30 L92 18 L148 18 L175 30 L218 65 L194 106 L168 88 L168 238 L72 238 L72 88 L46 106 L22 65 Z"
            fill={kit.homePrimary}
            stroke={kit.homeSecondary}
            strokeWidth="3"
          />
          {/* Pattern overlays */}
          {kit.pattern === 'chevron' && (
            <path d="M72 135 L120 172 L168 135 L168 162 L120 198 L72 162 Z" fill={kit.homeSecondary} opacity="0.9" />
          )}
          {kit.pattern === 'stripes' && (
            <>
              <rect x="86" y="24" width="12" height="212" fill={kit.homeSecondary} opacity="0.7" />
              <rect x="114" y="20" width="12" height="216" fill={kit.homeSecondary} opacity="0.7" />
              <rect x="142" y="24" width="12" height="212" fill={kit.homeSecondary} opacity="0.7" />
            </>
          )}
          {kit.pattern === 'gradient' && (
            <rect x="72" y="138" width="96" height="98" fill={kit.homeSecondary} opacity="0.4" />
          )}
          {/* Collar */}
          <path d="M92 18 L120 42 L148 18" fill="none" stroke={kit.homeSecondary} strokeWidth="5" />
          {/* Sleeve Sponsor */}
          <text x="48" y="84" fontSize="7.5" fill="#ffffff" fontWeight="700" textAnchor="middle" transform="rotate(-24 48 84)">
            {kit.sleeveSponsorText.slice(0, 10)}
          </text>
          {/* Chest Sponsor */}
          <rect x="74" y="96" width="92" height="26" rx="3" fill="#080d14" opacity="0.82" />
          <text
            x="120"
            y="112.5"
            fontSize={kit.frontSponsorText.length > 13 ? '8.5' : '10'}
            fill="#f8fafc"
            fontWeight="800"
            textAnchor="middle"
          >
            {kit.frontSponsorText.slice(0, 18)}
          </text>
          {/* Abbreviation Badge */}
          <text x="120" y="76" fontSize="13" fill={kit.homeSecondary} fontWeight="900" textAnchor="middle">
            {career.franchise.shortName}
          </text>
        </svg>
        <p className="text-xs text-slate-400 mt-3">
          Equipment Partner: <span className="text-slate-200 font-semibold">{kit.equipmentBrand}</span>
        </p>
      </div>

      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-2">
          <Shirt className="w-4 h-4 text-[#e2a83b]" />
          <h3 className="font-broadcast text-xl font-bold text-slate-50">Kit Customisation Studio</h3>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">Primary</span>
            <input
              type="color"
              value={kit.homePrimary}
              onChange={(e) => onUpdateKit({ homePrimary: e.target.value })}
              className="h-10 w-full rounded bg-[#111b2a] border border-white/15 cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">Secondary</span>
            <input
              type="color"
              value={kit.homeSecondary}
              onChange={(e) => onUpdateKit({ homeSecondary: e.target.value })}
              className="h-10 w-full rounded bg-[#111b2a] border border-white/15 cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">Accent</span>
            <input
              type="color"
              value={kit.homeAccent}
              onChange={(e) => onUpdateKit({ homeAccent: e.target.value })}
              className="h-10 w-full rounded bg-[#111b2a] border border-white/15 cursor-pointer"
            />
          </label>
        </div>

        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Jersey Pattern</span>
          <div className="grid grid-cols-4 gap-2">
            {(['chevron', 'stripes', 'gradient', 'classic'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onUpdateKit({ pattern: p })}
                className={`py-2 rounded text-xs font-bold capitalize cursor-pointer ${
                  kit.pattern === p
                    ? 'bg-[#e2a83b] text-[#090d14]'
                    : 'bg-[#111b2a] text-slate-300 border border-white/10'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">Chest Sponsor Text</span>
            <input
              type="text"
              value={kit.frontSponsorText}
              onChange={(e) => onUpdateKit({ frontSponsorText: e.target.value })}
              className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-xs text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">Sleeve Sponsor Text</span>
            <input
              type="text"
              value={kit.sleeveSponsorText}
              onChange={(e) => onUpdateKit({ sleeveSponsorText: e.target.value })}
              className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-xs text-slate-100"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

/* ── COMMERCIAL OPS (Equipment, Ticketing, Merch, Media, Stadium, Ownership) */

export const CommercialOpsView: React.FC<{
  mode: 'equipment' | 'ticketing' | 'merchandise' | 'media-rights' | 'stadium' | 'ownership';
  career: CareerState;
  onUpdateTicketPrice: (price: number) => void;
  onUpdateMerchIndex: (index: number) => void;
}> = ({ mode, career, onUpdateTicketPrice, onUpdateMerchIndex }) => {
  const stadium = getStadiumById(career.franchise.stadiumId);
  const nextOppId = career.teams.find((t) => !t.isUser)?.id ?? 'bpcl-mum';
  const projGate = computeProjectedMatchTicketLakhs(career, nextOppId);

  if (mode === 'ticketing') {
    return (
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Ticket className="w-5 h-5 text-[#e2a83b]" />
          <h3 className="font-broadcast text-2xl font-bold text-slate-50">
            Ticketing &amp; Gate Revenue Control
          </h3>
        </div>
        <p className="text-xs text-slate-400">
          {stadium.name} · Capacity {formatIndianNumber(stadium.capacity)} seats · Fan Popularity{' '}
          {career.franchise.fanPopularity}/100
        </p>
        <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300 font-semibold">Average Ticket Price</span>
            <span className="font-mono font-bold text-[#e2a83b] tabular-nums">
              ₹{formatIndianNumber(career.franchise.ticketPriceRupees)}
            </span>
          </div>
          <input
            type="range"
            min={500}
            max={4500}
            step={100}
            value={career.franchise.ticketPriceRupees}
            onChange={(e) => onUpdateTicketPrice(Number(e.target.value))}
            className="w-full accent-[#e2a83b] cursor-pointer"
          />
          <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>Mass Market (₹500)</span>
            <span className="text-emerald-300 font-bold">
              Projected Gate / Match: {formatRupeesFromLakhs(projGate)}
            </span>
            <span>Premium (₹4,500)</span>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'merchandise') {
    return (
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#e2a83b]" />
          <h3 className="font-broadcast text-2xl font-bold text-slate-50">
            Merchandise &amp; Official Fan Store
          </h3>
        </div>
        <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300 font-semibold">Merch Pricing Multiplier</span>
            <span className="font-mono font-bold text-[#e2a83b] tabular-nums">
              {career.franchise.merchPriceIndex.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.8}
            max={1.4}
            step={0.05}
            value={career.franchise.merchPriceIndex}
            onChange={(e) => onUpdateMerchIndex(Number(e.target.value))}
            className="w-full accent-[#e2a83b] cursor-pointer"
          />
          <div className="text-xs text-emerald-300 font-semibold tabular-nums">
            Est. Matchday Merch Revenue:{' '}
            {formatRupeesFromLakhs(Math.round(career.franchise.fanPopularity * 1.6 * career.franchise.merchPriceIndex + 20))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'media-rights') {
    return (
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Tv className="w-5 h-5 text-[#e2a83b]" />
          <h3 className="font-broadcast text-2xl font-bold text-slate-50">BPCL Media &amp; Broadcast Rights</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
            <div className="text-[11px] text-slate-400">Central Broadcast Share</div>
            <div className="font-broadcast text-3xl text-emerald-300 font-bold">
              {formatRupeesFromLakhs(career.franchise.mediaRightsContractLakhs)}
            </div>
          </div>
          <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
            <div className="text-[11px] text-slate-400">Digital Streaming Partner</div>
            <div className="text-base font-bold text-slate-100 mt-1">
              {career.sponsors.digital?.name ?? 'Open Slot'}
            </div>
          </div>
          <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
            <div className="text-[11px] text-slate-400">Commercial Reputation</div>
            <div className="font-broadcast text-3xl text-[#e2a83b] font-bold">
              {career.franchise.commercialReputation}/100
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'stadium') {
    return (
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#e2a83b]" />
          <h3 className="font-broadcast text-2xl font-bold text-slate-50">{stadium.name}</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs tabular-nums">
          <div className="bg-[#111b2a] rounded-lg p-3 border border-white/10">
            <div className="text-slate-400">City</div>
            <div className="text-base font-bold text-slate-100 mt-0.5">{stadium.city}</div>
          </div>
          <div className="bg-[#111b2a] rounded-lg p-3 border border-white/10">
            <div className="text-slate-400">Capacity</div>
            <div className="text-base font-bold text-[#e2a83b] mt-0.5">
              {formatIndianNumber(stadium.capacity)}
            </div>
          </div>
          <div className="bg-[#111b2a] rounded-lg p-3 border border-white/10">
            <div className="text-slate-400">Tenure</div>
            <div className="text-base font-bold text-slate-100 mt-0.5 capitalize">
              {career.franchise.stadiumOwnership.replace('-', ' ')}
            </div>
          </div>
          <div className="bg-[#111b2a] rounded-lg p-3 border border-white/10">
            <div className="text-slate-400">Boundary Avg</div>
            <div className="text-base font-bold text-sky-300 mt-0.5">
              {stadium.boundaryRadius} m
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
      <h3 className="font-broadcast text-2xl font-bold text-slate-50">
        {mode === 'equipment' ? 'Official Equipment & Gear Contracts' : 'Franchise Ownership & Board Governance'}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 tabular-nums">
        <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
          <div className="text-[11px] text-slate-400">
            {mode === 'equipment' ? 'Kit & Willow Brand' : 'Owner Group'}
          </div>
          <div className="text-base font-bold text-slate-100 mt-1">
            {mode === 'equipment' ? career.franchise.kit.equipmentBrand : career.franchise.ownerName}
          </div>
        </div>
        <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
          <div className="text-[11px] text-slate-400">
            {mode === 'equipment' ? 'Equipment Partner Deal' : 'Franchise Valuation'}
          </div>
          <div className="font-broadcast text-3xl text-[#e2a83b] font-bold">
            {mode === 'equipment'
              ? career.sponsors.equipment?.name ?? 'Open'
              : formatRupeesFromLakhs(career.franchise.brandValueLakhs)}
          </div>
        </div>
        <div className="bg-[#111b2a] rounded-lg p-4 border border-white/10">
          <div className="text-[11px] text-slate-400">
            {mode === 'equipment' ? 'Active Sponsor Deals' : 'Board Confidence'}
          </div>
          <div className="font-broadcast text-3xl text-emerald-300 font-bold">
            {mode === 'equipment'
              ? `${Object.keys(career.sponsors).length} / 9`
              : `${career.manager.boardConfidence}%`}
          </div>
        </div>
      </div>
    </div>
  );
};
