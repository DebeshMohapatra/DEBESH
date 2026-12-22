import React from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Globe2,
  Lock,
  Play,
  Shield,
  Trophy,
} from 'lucide-react';
import {
  canPlayCompetitiveMatch,
  evaluateProgressionChecks,
} from '../game/careerEngine';
import { CareerNavSection, CareerState } from '../game/careerTypes';
import { getStadiumById } from '../game/data';
import { formatRupeesFromLakhs } from '../game/formatters';
import { MediaFeed } from './MediaFeed';

/* ── DASHBOARD ───────────────────────────────────────────────────────────── */

export const DashboardView: React.FC<{
  career: CareerState;
  onJump: (s: CareerNavSection) => void;
  onAttemptPlayMatch: () => void;
}> = ({ career, onJump, onAttemptPlayMatch }) => {
  const checks = evaluateProgressionChecks(career);
  const lockStatus = canPlayCompetitiveMatch(career);
  const sorted = [...career.teams].sort((a, b) => b.points - a.points || b.netRunRate - a.netRunRate);
  const userRank = sorted.findIndex((t) => t.isUser) + 1;
  const nextFixture =
    career.fixtures.find((f) => f.id === career.activeFixtureId && !f.completed) ??
    career.fixtures.find((f) => !f.completed && (f.homeTeamId === career.franchise.id || f.awayTeamId === career.franchise.id));
  const nextOppId = nextFixture
    ? nextFixture.homeTeamId === career.franchise.id
      ? nextFixture.awayTeamId
      : nextFixture.homeTeamId
    : null;
  const nextOpp = nextOppId ? career.teams.find((t) => t.id === nextOppId) : null;

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">BPCL Table Rank</div>
          <div className="font-broadcast text-3xl font-bold text-[#e2a83b]">
            #{userRank} / {career.teams.length}
          </div>
          <div className="text-[11px] text-slate-400">
            Season {career.season} · {sorted[userRank - 1]?.points ?? 0} pts
          </div>
        </div>
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Operating Cash</div>
          <div className="font-broadcast text-3xl font-bold text-emerald-300">
            {formatRupeesFromLakhs(career.franchise.operatingBudgetLakhs)}
          </div>
          <div className="text-[11px] text-slate-400">
            Purse: {formatRupeesFromLakhs(career.franchise.auctionBudgetLakhs)}
          </div>
        </div>
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Manager Reputation</div>
          <div className="font-broadcast text-3xl font-bold text-sky-300">
            {career.manager.reputation} / 100
          </div>
          <div className="text-[11px] text-slate-400">
            Tier {career.manager.careerTier} · Board {career.manager.boardConfidence}%
          </div>
        </div>
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Brand Valuation</div>
          <div className="font-broadcast text-3xl font-bold text-slate-50">
            {formatRupeesFromLakhs(career.franchise.brandValueLakhs)}
          </div>
          <div className="text-[11px] text-slate-400">
            Popularity {career.franchise.fanPopularity}/100
          </div>
        </div>
      </div>

      {/* Match Day Card + Mandatory Onboarding Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <h3 className="font-broadcast text-2xl font-bold text-slate-50">
                Mandatory Team-Building Checklist
              </h3>
              <p className="text-xs text-slate-400">
                First competitive match stays strictly locked until every step below is complete.
              </p>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded ${
                lockStatus.unlocked
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/35'
                  : 'bg-amber-950 text-amber-300 border border-amber-500/35'
              }`}
            >
              {checks.filter((c) => c.passed).length} / {checks.length} Complete
            </span>
          </div>

          <div className="space-y-2">
            {checks.map((chk) => (
              <div
                key={chk.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 ${
                  chk.passed
                    ? 'bg-[#0e1c1a] border-emerald-500/30'
                    : 'bg-[#111b2a] border-white/10'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {chk.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-100">{chk.label}</div>
                    <div className="text-[11px] text-slate-400">{chk.description}</div>
                  </div>
                </div>
                {!chk.passed && (
                  <button
                    type="button"
                    onClick={() => onJump(chk.targetSection)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    Open <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Next Fixture Card */}
        <div className="space-y-4">
          <div className="bg-[#0a1019] border border-[#e2a83b]/35 rounded-xl p-5 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e2a83b]">
              Next BPCL Fixture
            </div>
            {nextFixture && nextOpp ? (
              <>
                <h4 className="font-broadcast text-3xl font-extrabold text-slate-50 leading-tight">
                  {career.franchise.shortName} vs {nextOpp.shortName}
                </h4>
                <p className="text-xs text-slate-300">
                  Round {nextFixture.round} · {nextFixture.dateIso} ·{' '}
                  {getStadiumById(nextFixture.stadiumId).name}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-400">Season fixtures ready.</p>
            )}
            <button
              type="button"
              data-testid="dashboard-play-match-btn"
              onClick={onAttemptPlayMatch}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg font-broadcast text-lg font-bold tracking-wider cursor-pointer ${
                lockStatus.unlocked
                  ? 'bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14]'
                  : 'bg-[#1b2434] hover:bg-[#232f44] text-amber-300 border border-amber-500/40'
              }`}
            >
              {lockStatus.unlocked ? (
                <>
                  <Play className="w-4 h-4 fill-current" /> Launch 3D Match Day
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" /> Match Locked ({lockStatus.incomplete.length} Left)
                </>
              )}
            </button>
            {career.lastMatchSummary && (
              <div className="rounded bg-[#111b2a] border border-white/10 p-2.5 text-[11px] text-slate-300">
                Last: <strong className="text-slate-100">{career.lastMatchSummary.resultText}</strong> · Match Rev{' '}
                <span className="text-emerald-300 font-mono">
                  {formatRupeesFromLakhs(career.lastMatchSummary.matchRevenueLakhs)}
                </span>
              </div>
            )}
          </div>

          <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Latest Press &amp; Buzz
            </h4>
            <MediaFeed items={career.mediaFeed.slice(0, 2)} compact />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── CAREER PROGRESSION & JOB OFFERS ─────────────────────────────────────── */

const TIERS = [
  { key: 'A', label: 'Tier A · Franchise Founder', desc: 'Establish BPCL franchise & compete in Season 1.' },
  { key: 'B', label: 'Tier B · Playoff Contender', desc: 'Reach 48+ Reputation through consistent BPCL wins.' },
  { key: 'C', label: 'Tier C · State & Youth Pathway', desc: 'Reach 58+ Reputation to unlock State U19 & Domestic roles.' },
  { key: 'D', label: 'Tier D · India A & National Staff', desc: 'Reach 72+ Reputation to unlock India A & Assistant Coach offers.' },
  { key: 'E', label: 'Tier E · International Head Coach', desc: 'Reach 84+ Reputation for global T20/ODI/Test boards.' },
];

export const CareerProgressionView: React.FC<{ career: CareerState }> = ({ career }) => (
  <div className="space-y-4">
    <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5">
      <h3 className="font-broadcast text-2xl font-bold text-slate-50 mb-3">
        India-First Career Pathway (Tiers A → E)
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
        {TIERS.map((t) => {
          const active = career.manager.careerTier === t.key;
          return (
            <div
              key={t.key}
              className={`rounded-lg border p-3 ${
                active ? 'bg-[#1c160b] border-[#e2a83b]/60' : 'bg-[#111b2a] border-white/10'
              }`}
            >
              <div className="text-xs font-bold text-[#e2a83b]">{t.label}</div>
              <p className="text-[11px] text-slate-300 mt-1">{t.desc}</p>
            </div>
          );
        })}
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {career.jobOffers.map((offer) => {
        const unlocked = career.manager.reputation >= offer.minReputation;
        return (
          <div
            key={offer.id}
            className={`rounded-xl border p-4 ${
              unlocked ? 'bg-[#0e1c1a] border-emerald-500/40' : 'bg-[#0a1019] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#e2a83b]">Tier {offer.tier} · {offer.country}</span>
              <span className={`font-mono ${unlocked ? 'text-emerald-300' : 'text-slate-400'}`}>
                {unlocked ? 'Eligible' : `Needs ${offer.minReputation} Rep`}
              </span>
            </div>
            <h4 className="text-base font-bold text-slate-50 mt-1">{offer.roleTitle}</h4>
            <p className="text-xs text-slate-300">{offer.orgName}</p>
            <p className="text-[11px] text-slate-400 mt-1.5">{offer.reason}</p>
            <div className="mt-2 font-mono text-xs text-emerald-300">
              Offer Package: {formatRupeesFromLakhs(offer.salaryLakhs)}/yr
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/* ── FIXTURES ────────────────────────────────────────────────────────────── */

export const FixturesView: React.FC<{
  career: CareerState;
  onSimRound: (round: number) => void;
  onAttemptPlayMatch: () => void;
}> = ({ career, onSimRound, onAttemptPlayMatch }) => {
  const userFixtures = career.fixtures.filter(
    (f) => f.homeTeamId === career.franchise.id || f.awayTeamId === career.franchise.id
  );
  return (
    <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#e2a83b]" />
          <h3 className="font-broadcast text-xl font-bold text-slate-50">
            BPCL Season {career.season} Fixtures
          </h3>
        </div>
        <button
          type="button"
          onClick={onAttemptPlayMatch}
          className="px-3.5 py-1.5 rounded bg-[#e2a83b] text-[#090d14] text-xs font-bold cursor-pointer"
        >
          Play Next Match
        </button>
      </div>
      <table className="w-full text-xs text-left min-w-[680px]">
        <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
          <tr>
            <th className="p-2.5">Rnd</th>
            <th className="p-2.5">Date</th>
            <th className="p-2.5">Matchup</th>
            <th className="p-2.5">Venue</th>
            <th className="p-2.5">Result</th>
            <th className="p-2.5 text-right">AI Games</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {userFixtures.map((fx) => {
            const h = career.teams.find((t) => t.id === fx.homeTeamId)!;
            const a = career.teams.find((t) => t.id === fx.awayTeamId)!;
            return (
              <tr key={fx.id} className="hover:bg-white/[0.03]">
                <td className="p-2.5 font-mono text-[#e2a83b]">R{fx.round}</td>
                <td className="p-2.5 font-mono text-slate-400">{fx.dateIso}</td>
                <td className="p-2.5 font-semibold text-slate-100">
                  {h.name} vs {a.name}
                </td>
                <td className="p-2.5 text-slate-400">{getStadiumById(fx.stadiumId).name}</td>
                <td className="p-2.5 text-emerald-300 font-semibold">
                  {fx.completed ? fx.resultText : 'Upcoming'}
                </td>
                <td className="p-2.5 text-right">
                  {!fx.completed && (
                    <button
                      type="button"
                      onClick={() => onSimRound(fx.round)}
                      className="px-2.5 py-1 rounded bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
                    >
                      Sim AI Round
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/* ── COMPETITIONS (BPCL STANDINGS + INDIAN DOMESTIC + 12 INTL BOARDS) ────── */

export const CompetitionsView: React.FC<{ career: CareerState }> = ({ career }) => {
  const sorted = [...career.teams].sort((a, b) => b.points - a.points || b.netRunRate - a.netRunRate);
  return (
    <div className="space-y-4">
      {/* BPCL Table */}
      <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
          <Trophy className="w-4 h-4 text-[#e2a83b]" />
          <h3 className="font-broadcast text-xl font-bold text-slate-50">
            {career.rules.leagueName} ({career.rules.shortName}) Standings
          </h3>
        </div>
        <table className="w-full text-xs text-left min-w-[640px] tabular-nums">
          <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="p-2.5">Pos</th>
              <th className="p-2.5">Franchise</th>
              <th className="p-2.5 text-right">P</th>
              <th className="p-2.5 text-right">W</th>
              <th className="p-2.5 text-right">L</th>
              <th className="p-2.5 text-right">Pts</th>
              <th className="p-2.5 text-right">NRR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sorted.map((t, idx) => (
              <tr key={t.id} className={t.isUser ? 'bg-[#1c160b]/80' : 'hover:bg-white/[0.03]'}>
                <td className="p-2.5 font-mono text-[#e2a83b] font-bold">#{idx + 1}</td>
                <td className="p-2.5 font-semibold text-slate-100">
                  {t.name} {t.isUser ? '(You)' : ''}
                </td>
                <td className="p-2.5 text-right font-mono">{t.played}</td>
                <td className="p-2.5 text-right font-mono text-emerald-300">{t.won}</td>
                <td className="p-2.5 text-right font-mono text-red-300">{t.lost}</td>
                <td className="p-2.5 text-right font-mono font-bold text-slate-50">{t.points}</td>
                <td className="p-2.5 text-right font-mono text-sky-300">
                  {t.netRunRate >= 0 ? `+${t.netRunRate.toFixed(2)}` : t.netRunRate.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Indian Domestic Pathway */}
      <div>
        <h3 className="font-broadcast text-xl font-bold text-slate-50 mb-2 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#e2a83b]" /> Indian Domestic Cricket Ecosystem
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {career.domesticCompetitions.map((comp) => (
            <div key={comp.id} className="bg-[#0a1019] border border-white/10 rounded-xl p-3.5 space-y-1">
              <div className="text-[10px] font-bold uppercase text-[#e2a83b]">{comp.formatLabel}</div>
              <h4 className="text-sm font-bold text-slate-100">{comp.name}</h4>
              <p className="text-[11px] text-slate-400">Leader: {comp.leaderTeam} · {comp.roundProgress}</p>
              <p className="text-[11px] text-sky-300">{comp.topRunScorer} · {comp.topWicketTaker}</p>
              <p className="text-[10px] text-emerald-300 pt-1">{comp.emergingAlert}</p>
            </div>
          ))}
        </div>
      </div>

      {/* International Boards */}
      <div>
        <h3 className="font-broadcast text-xl font-bold text-slate-50 mb-2 flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-sky-300" /> Global International Boards (12 Nations)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {career.internationalBoards.map((b) => (
            <div key={b.id} className="bg-[#0a1019] border border-white/10 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-100">{b.country}</span>
                <span className="font-mono text-[10px] text-[#e2a83b]">{b.code}</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                T20 #{b.rankingT20} · ODI #{b.rankingODI} · Test #{b.rankingTest}
              </p>
              <p className={`text-[10px] mt-1 font-semibold ${b.vacancyOpen ? 'text-emerald-300' : 'text-slate-500'}`}>
                {b.vacancyOpen ? `Vacancy: ${b.availableRole} (Rep ${b.minManagerReputation}+)` : 'Role Filled'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── SCOUTING, ANALYTICS, NEWS, HISTORY, SETTINGS ────────────────────────── */

export const ScoutingView: React.FC<{ career: CareerState }> = ({ career }) => {
  const emerging = career.playerPool.filter((p) => career.playerMeta[p.id]?.isEmergingIndian).slice(0, 12);
  return (
    <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
      <h3 className="font-broadcast text-2xl font-bold text-slate-50">
        Emerging Indian Talent &amp; Scouting Network
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {emerging.map((p) => {
          const m = career.playerMeta[p.id];
          return (
            <div key={p.id} className="bg-[#111b2a] border border-white/10 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-100">{p.name}</span>
                <span className="font-mono text-xs text-[#e2a83b]">POT {m.potential}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {m.auctionRole} · Age {m.age} · Form {m.form}%
              </p>
              <p className="text-[11px] text-amber-300 mt-1">Weakness: {p.battingWeaknesses[0]}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AnalyticsView: React.FC<{ career: CareerState }> = ({ career }) => (
  <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
    <div className="flex items-center gap-2">
      <BarChart3 className="w-5 h-5 text-[#e2a83b]" />
      <h3 className="font-broadcast text-2xl font-bold text-slate-50">
        Franchise Performance &amp; Valuation Analytics
      </h3>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
      <div className="bg-[#111b2a] rounded-lg p-3.5 border border-white/10">
        <div className="text-[11px] text-slate-400">Matches Managed</div>
        <div className="font-broadcast text-3xl font-bold text-slate-50">{career.manager.matchesManaged}</div>
      </div>
      <div className="bg-[#111b2a] rounded-lg p-3.5 border border-white/10">
        <div className="text-[11px] text-slate-400">Wins / Losses</div>
        <div className="font-broadcast text-3xl font-bold text-emerald-300">
          {career.manager.matchesWon}W – {career.manager.matchesLost}L
        </div>
      </div>
      <div className="bg-[#111b2a] rounded-lg p-3.5 border border-white/10">
        <div className="text-[11px] text-slate-400">Active Sponsors</div>
        <div className="font-broadcast text-3xl font-bold text-[#e2a83b]">
          {Object.keys(career.sponsors).length} / 9
        </div>
      </div>
      <div className="bg-[#111b2a] rounded-lg p-3.5 border border-white/10">
        <div className="text-[11px] text-slate-400">Hired Staff</div>
        <div className="font-broadcast text-3xl font-bold text-sky-300">
          {career.staff.filter((s) => s.hired).length}
        </div>
      </div>
    </div>
  </div>
);

export const NewsView: React.FC<{ career: CareerState }> = ({ career }) => (
  <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
    <h3 className="font-broadcast text-2xl font-bold text-slate-50">
      Press Desk &amp; Social Media Feed
    </h3>
    <MediaFeed items={career.mediaFeed} />
  </div>
);

export const HistoryView: React.FC<{ career: CareerState }> = ({ career }) => (
  <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-3">
    <div className="flex items-center gap-2">
      <Award className="w-5 h-5 text-[#e2a83b]" />
      <h3 className="font-broadcast text-2xl font-bold text-slate-50">
        Franchise Record Book &amp; Season History
      </h3>
    </div>
    {career.seasonHistory.length === 0 ? (
      <p className="text-xs text-slate-400">
        Complete Season {career.season} fixtures to record your championship finish, points, and net profit here.
      </p>
    ) : (
      <div className="space-y-2">
        {career.seasonHistory.map((h) => (
          <div key={h.season} className="bg-[#111b2a] border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-bold text-[#e2a83b]">Season {h.season}</span>
            <span className="text-slate-100">Champion: {h.championName}</span>
            <span className="text-sky-300">Your Finish: #{h.userFinishPos} ({h.userPoints} pts)</span>
            <span className="text-emerald-300">Net: {formatRupeesFromLakhs(h.netProfitLakhs)}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const SettingsView: React.FC<{
  career: CareerState;
  onOpenSaveModal: () => void;
  onReturnTitle: () => void;
}> = ({ career, onOpenSaveModal, onReturnTitle }) => (
  <div className="bg-[#0a1019] border border-white/10 rounded-xl p-5 space-y-4">
    <h3 className="font-broadcast text-2xl font-bold text-slate-50">
      Career Settings &amp; Storage
    </h3>
    <div className="text-xs text-slate-300 space-y-1">
      <p>Active Save Slot: <strong className="text-[#e2a83b]">Slot {career.saveSlotId}</strong></p>
      <p>League Rules: {career.rules.leagueName} ({career.rules.oversPerMatch} overs/innings, {career.rules.minSquadSize}–{career.rules.maxSquadSize} squad cap)</p>
      <p>Last Saved: {new Date(career.lastSavedIso).toLocaleString('en-IN')}</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={onOpenSaveModal}
        className="px-4 py-2 rounded-lg bg-[#e2a83b] text-[#090d14] text-xs font-bold cursor-pointer"
      >
        Open Save / Load Slots
      </button>
      <button
        type="button"
        onClick={onReturnTitle}
        className="px-4 py-2 rounded-lg bg-[#162338] border border-white/15 text-slate-100 text-xs font-semibold cursor-pointer"
      >
        Back to Stadium Title View
      </button>
    </div>
  </div>
);
