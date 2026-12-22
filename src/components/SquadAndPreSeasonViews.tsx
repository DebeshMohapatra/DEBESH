import React from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Dumbbell,
  FastForward,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  getSalaryCommitmentLakhs,
  getSquadPlayers,
  getStaffPayrollLakhs,
} from '../game/careerEngine';
import { CareerState } from '../game/careerTypes';
import { formatRupeesFromLakhs } from '../game/formatters';
import { TacticalOrders } from '../game/types';

/* ── SQUAD, XI, LEADERSHIP & CONTRACTS ───────────────────────────────────── */

interface SquadViewProps {
  career: CareerState;
  onAutoCompleteSquad: () => void;
  onAutoSelectXI: () => void;
  onToggleXI: (playerId: string) => void;
  onSetLeadership: (captainId: string | null, viceCaptainId: string | null) => void;
  onFinaliseContracts: () => void;
  onJumpToSection: (section: CareerState['activeSection']) => void;
}

export const SquadView: React.FC<SquadViewProps> = ({
  career,
  onAutoCompleteSquad,
  onAutoSelectXI,
  onToggleXI,
  onSetLeadership,
  onFinaliseContracts,
  onJumpToSection,
}) => {
  const squad = getSquadPlayers(career);
  const wkCount = squad.filter((p) => p.role === 'Wicketkeeper').length;
  const batCount = squad.filter((p) => p.role === 'Batter').length;
  const bowlCount = squad.filter((p) => p.role === 'Bowler').length;
  const overseasSquad = squad.filter((p) => career.playerMeta[p.id]?.isOverseas).length;
  const overseasXI = career.playingXIIds.filter((id) => career.playerMeta[id]?.isOverseas).length;
  const salaryTotal = getSalaryCommitmentLakhs(career);
  const allFinalised =
    career.rosterIds.length >= career.rules.minSquadSize &&
    career.rosterIds.every((id) => career.contracts[id]?.finalised);

  return (
    <div className="space-y-4">
      {/* Validation Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 tabular-nums">
        {[
          {
            label: 'Squad Size (OS)',
            val: `${squad.length}/${career.rules.minSquadSize}–${career.rules.maxSquadSize} (${overseasSquad}/${career.rules.maxOverseasInSquad})`,
            ok:
              squad.length >= career.rules.minSquadSize &&
              squad.length <= career.rules.maxSquadSize &&
              overseasSquad <= career.rules.maxOverseasInSquad,
          },
          {
            label: 'Keepers',
            val: `${wkCount} (min ${career.rules.minWicketkeepers})`,
            ok: wkCount >= career.rules.minWicketkeepers,
          },
          {
            label: 'Batters',
            val: `${batCount} (min ${career.rules.minBatters})`,
            ok: batCount >= career.rules.minBatters,
          },
          {
            label: 'Bowlers',
            val: `${bowlCount} (min ${career.rules.minBowlers})`,
            ok: bowlCount >= career.rules.minBowlers,
          },
          {
            label: 'Playing XI (OS)',
            val: `${career.playingXIIds.length}/11 (${overseasXI}/4 OS)`,
            ok: career.playingXIIds.length === 11 && overseasXI <= career.rules.maxOverseasInXI,
          },
          {
            label: 'Salary Cap',
            val: `${formatRupeesFromLakhs(salaryTotal)} / ${formatRupeesFromLakhs(career.rules.salaryCapLakhs)}`,
            ok: salaryTotal <= career.rules.salaryCapLakhs,
          },
        ].map((item) => (
          <div
            key={item.label}
            className={`rounded-lg border p-2.5 ${
              item.ok ? 'bg-[#0a1019] border-emerald-500/35' : 'bg-[#1a1114] border-amber-500/40'
            }`}
          >
            <div className="text-[10px] text-slate-400 uppercase">{item.label}</div>
            <div className={`text-xs font-mono font-bold mt-0.5 ${item.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#0a1019] border border-white/10 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="auto-build-squad-btn"
            onClick={onAutoCompleteSquad}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-sky-300" />
            Auto-Build Valid Squad
          </button>
          <button
            type="button"
            onClick={onAutoSelectXI}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#e2a83b]" />
            Auto-Pick Playing XI
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="finalise-contracts-btn"
            disabled={squad.length < career.rules.minSquadSize || career.playingXIIds.length !== 11 || !career.captainId}
            onClick={onFinaliseContracts}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e2a83b] hover:bg-[#eab855] disabled:opacity-40 text-[#090d14] text-xs font-bold cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            {allFinalised ? 'Contracts Registered' : 'Finalise Contracts & Register'}
          </button>
          {allFinalised && (
            <button
              type="button"
              onClick={() => onJumpToSection('training')}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              Pre-Season Camp
            </button>
          )}
        </div>
      </div>

      {/* Leadership Group */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e2a83b]">
            Team Captain
          </span>
          <select
            value={career.captainId ?? ''}
            onChange={(e) => onSetLeadership(e.target.value || null, career.viceCaptainId)}
            className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-xs text-slate-100"
          >
            <option value="">Select Captain</option>
            {squad.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.role} · Clutch {p.clutchRating})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
            Vice-Captain
          </span>
          <select
            value={career.viceCaptainId ?? ''}
            onChange={(e) => onSetLeadership(career.captainId, e.target.value || null)}
            className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-xs text-slate-100"
          >
            <option value="">Select Vice-Captain</option>
            {squad
              .filter((p) => p.id !== career.captainId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role} · Clutch {p.clutchRating})
                </option>
              ))}
          </select>
        </label>
      </div>

      {/* Roster Table */}
      <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
        <table className="w-full text-xs text-left min-w-[740px]">
          <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="p-2.5">Status</th>
              <th className="p-2.5">Player</th>
              <th className="p-2.5">Role</th>
              <th className="p-2.5 text-right">Bat/Bwl</th>
              <th className="p-2.5 text-right">Form / Fit</th>
              <th className="p-2.5 text-right">Contract</th>
              <th className="p-2.5 text-right">Toggle XI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 tabular-nums">
            {squad.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-400">
                  No players signed yet. Visit the Mega Auction or click &ldquo;Auto-Build Valid Squad&rdquo; after the auction.
                </td>
              </tr>
            ) : (
              squad.map((p) => {
                const m = career.playerMeta[p.id];
                const c = career.contracts[p.id];
                const inXI = career.playingXIIds.includes(p.id);
                const isC = career.captainId === p.id;
                const isVC = career.viceCaptainId === p.id;
                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="p-2.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          inXI
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/35'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {inXI ? 'Playing XI' : 'Reserve'}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <div className="font-semibold text-slate-100">
                        {p.name}{' '}
                        {isC && <span className="text-[#e2a83b] font-mono text-[10px]">(C)</span>}
                        {isVC && <span className="text-sky-300 font-mono text-[10px]">(VC)</span>}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {m.nationality}
                        {m.isOverseas ? ' · Overseas' : m.isEmergingIndian ? ' · Emerging' : ''} · Age {m.age}
                      </div>
                    </td>
                    <td className="p-2.5 text-slate-300">{m.auctionRole}</td>
                    <td className="p-2.5 text-right font-mono text-slate-200">
                      {p.battingRating}/{p.bowlingRating}
                    </td>
                    <td className="p-2.5 text-right font-mono text-slate-300">
                      {m.form}% / {m.fitness}%
                    </td>
                    <td className="p-2.5 text-right font-mono">
                      <div className="text-[#e2a83b]">{formatRupeesFromLakhs(c?.annualSalaryLakhs ?? 0)}</div>
                      <div className={`text-[10px] ${c?.finalised ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {c?.finalised ? 'Registered' : 'Pending'}
                      </div>
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleXI(p.id)}
                        className="px-2.5 py-1 rounded bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-[11px] font-semibold text-slate-100 cursor-pointer"
                      >
                        {inXI ? 'Move to Bench' : 'Add to XI'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ── STAFF HIRING ─────────────────────────────────────────────────────────── */

interface StaffViewProps {
  career: CareerState;
  onHireStaff: (staffId: string) => void;
}

export const StaffView: React.FC<StaffViewProps> = ({ career, onHireStaff }) => {
  const payroll = getStaffPayrollLakhs(career);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div>
          <h3 className="font-broadcast text-2xl font-bold text-slate-50">
            Coaching &amp; Management Staff
          </h3>
          <p className="text-xs text-slate-400">
            Essential roles required for registration: Head Coach, Batting Coach, Bowling Coach, and Physiotherapist.
          </p>
        </div>
        <div className="text-right tabular-nums">
          <div className="text-[11px] text-slate-400">Annual Staff Payroll</div>
          <div className="font-mono text-lg font-bold text-[#e2a83b]">
            {formatRupeesFromLakhs(payroll)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {career.staff.map((st) => (
          <div
            key={st.id}
            className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
              st.hired
                ? 'bg-[#0e1c1a] border-emerald-500/40'
                : 'bg-[#0a1019] border-white/10'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#e2a83b]">
                  {st.roleLabel} {st.isEssential ? '· Essential' : ''}
                </span>
                <span className="font-mono text-xs font-bold text-sky-300 tabular-nums">
                  {st.rating} OVR
                </span>
              </div>
              <h4 className="text-base font-bold text-slate-50 mt-1">{st.name}</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                {st.specialty} · {st.experienceYears} yrs exp
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums">
                {formatRupeesFromLakhs(st.annualSalaryLakhs)}/yr
              </span>
              {st.hired ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <UserCheck className="w-3.5 h-3.5" /> Appointed
                </span>
              ) : (
                <button
                  type="button"
                  data-testid={`hire-staff-${st.id}`}
                  disabled={career.franchise.operatingBudgetLakhs < st.annualSalaryLakhs}
                  onClick={() => onHireStaff(st.id)}
                  className="px-3 py-1.5 rounded bg-[#e2a83b] hover:bg-[#eab855] disabled:opacity-40 text-[#090d14] text-xs font-bold cursor-pointer"
                >
                  Hire
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── TACTICS ─────────────────────────────────────────────────────────────── */

interface TacticsViewProps {
  tactics: TacticalOrders;
  onUpdateTactics: (patch: Partial<TacticalOrders>) => void;
}

export const TacticsView: React.FC<TacticsViewProps> = ({ tactics, onUpdateTactics }) => (
  <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
    <div>
      <h3 className="font-broadcast text-2xl font-bold text-slate-50">
        Default Match Blueprint &amp; Tactical Orders
      </h3>
      <p className="text-xs text-slate-400">
        These defaults carry straight into every 3D stadium match and can be tweaked live ball-by-ball.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-[#111b2a] border border-white/10 rounded-lg p-3.5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[#e2a83b]">Batting Aggression</div>
        {(['defend', 'balanced', 'aggressive', 'assault'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onUpdateTactics({ battingAggression: v })}
            className={`w-full text-left px-3 py-2 rounded text-xs font-semibold capitalize cursor-pointer ${
              tactics.battingAggression === v
                ? 'bg-[#e2a83b] text-[#090d14]'
                : 'bg-[#0a1019] text-slate-300 border border-white/10'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="bg-[#111b2a] border border-white/10 rounded-lg p-3.5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300">Bowling Plan</div>
        {(['line-length', 'attacking', 'short-stuff', 'yorker-death', 'spin-web'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onUpdateTactics({ bowlingPlan: v })}
            className={`w-full text-left px-3 py-2 rounded text-xs font-semibold capitalize cursor-pointer ${
              tactics.bowlingPlan === v
                ? 'bg-sky-500 text-[#090d14]'
                : 'bg-[#0a1019] text-slate-300 border border-white/10'
            }`}
          >
            {v.replace('-', ' ')}
          </button>
        ))}
      </div>

      <div className="bg-[#111b2a] border border-white/10 rounded-lg p-3.5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Field Setting</div>
        {(['attacking', 'balanced', 'defensive', 'death'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onUpdateTactics({ fieldPreset: v })}
            className={`w-full text-left px-3 py-2 rounded text-xs font-semibold capitalize cursor-pointer ${
              tactics.fieldPreset === v
                ? 'bg-emerald-500 text-[#090d14]'
                : 'bg-[#0a1019] text-slate-300 border border-white/10'
            }`}
          >
            {v.replace('-', ' ')}
          </button>
        ))}
      </div>
    </div>
  </div>
);

/* ── TRAINING & PRE-SEASON CAMP ──────────────────────────────────────────── */

interface TrainingPreSeasonViewProps {
  career: CareerState;
  onRunActivity: (act: keyof CareerState['preSeason']['completedActivities']) => void;
  onCompleteAllQuick: () => void;
  onSetIntensity: (intensity: CareerState['preSeason']['trainingIntensity']) => void;
}

const PRE_SEASON_ACTIVITIES: {
  key: keyof CareerState['preSeason']['completedActivities'];
  label: string;
  desc: string;
}[] = [
  { key: 'teamMeeting', label: 'Squad Welcome Meeting', desc: 'Aligns roles, culture, and morale for Season kickoff.' },
  { key: 'fitnessCamp', label: 'Conditioning & Yo-Yo Camp', desc: 'Boosts stamina, injury resilience, and squad fitness.' },
  { key: 'battingCamp', label: 'Powerplay & Spin Batting Lab', desc: 'Sharpens timing and form against spin & short balls.' },
  { key: 'bowlingCamp', label: 'Death Yorker & Swing Sessions', desc: 'Improves execution and bowler rhythm under dew.' },
  { key: 'fieldingDrills', label: 'Boundary Save & Catching Drills', desc: 'Raises fielding consistency and direct-hit throws.' },
  { key: 'practiceMatch', label: 'Intra-Squad Practice Match', desc: 'Live match simulation validating your XI balance.' },
  { key: 'captainsBriefing', label: "Captain's Tactical Briefing", desc: 'Locks leadership roles and powerplay plans.' },
];

export const TrainingPreSeasonView: React.FC<TrainingPreSeasonViewProps> = ({
  career,
  onRunActivity,
  onCompleteAllQuick,
  onSetIntensity,
}) => {
  const completedCount = Object.values(career.preSeason.completedActivities).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { label: 'Camp Progress', val: `${completedCount} / 7 (5 req.)`, icon: ShieldCheck, color: 'text-[#e2a83b]' },
          { label: 'Team Fitness', val: `${career.preSeason.teamFitness}%`, icon: Dumbbell, color: 'text-emerald-300' },
          { label: 'Team Morale', val: `${career.preSeason.teamMorale}%`, icon: Activity, color: 'text-sky-300' },
          { label: 'Squad Cohesion', val: `${career.preSeason.teamCohesion}%`, icon: Users, color: 'text-amber-300' },
        ].map((m) => (
          <div key={m.label} className="bg-[#0a1019] border border-white/10 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{m.label}</span>
              <m.icon className={`w-4 h-4 ${m.color}`} />
            </div>
            <div className={`font-broadcast text-3xl font-bold tabular-nums mt-1 ${m.color}`}>{m.val}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1019] border border-white/10 rounded-xl p-3.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Camp Intensity:</span>
          {(['light', 'balanced', 'intense'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => onSetIntensity(level)}
              className={`px-3 py-1.5 rounded text-xs font-bold capitalize cursor-pointer ${
                career.preSeason.trainingIntensity === level
                  ? 'bg-[#e2a83b] text-[#090d14]'
                  : 'bg-[#111b2a] text-slate-300 border border-white/10'
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="run-all-preseason-btn"
          onClick={onCompleteAllQuick}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
          Complete All Pre-Season Drills
        </button>
      </div>

      {career.preSeason.practiceResultText && (
        <div className="rounded-lg bg-[#10201d] border border-emerald-500/35 px-4 py-2.5 text-xs text-emerald-200 font-semibold">
          {career.preSeason.practiceResultText}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {PRE_SEASON_ACTIVITIES.map((act) => {
          const done = career.preSeason.completedActivities[act.key];
          return (
            <div
              key={act.key}
              className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                done ? 'bg-[#0e1c1a] border-emerald-500/35' : 'bg-[#0a1019] border-white/10'
              }`}
            >
              <div>
                <h4 className="text-sm font-bold text-slate-100">{act.label}</h4>
                <p className="text-xs text-slate-400 mt-0.5">{act.desc}</p>
              </div>
              {done ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> Done
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onRunActivity(act.key)}
                  className="px-3.5 py-1.5 rounded bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Run Session
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
