import React from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Gavel,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { CareerNavSection } from '../game/careerTypes';
import { STADIUM_LIST } from '../game/data';
import { formatIndianNumber, formatRupeesFromLakhs } from '../game/formatters';
import { StadiumId } from '../game/types';

export interface RoadmapStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  done: boolean;
  targetSection: CareerNavSection;
}

interface TitleScreenProps {
  stadiumId: StadiumId;
  careerSummary: {
    franchiseName: string;
    season: number;
    hasSave: boolean;
    unlocked: boolean;
    completedChecks: number;
    totalChecks: number;
    cashLakhs: number;
    nextSection: CareerNavSection;
    roadmap: RoadmapStep[];
  };
  onOpenCareer: (section?: CareerNavSection) => void;
  onOpenAuction: () => void;
  onOpenSponsors: () => void;
  onOpenSaveModal: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  stadiumId,
  careerSummary,
  onOpenCareer,
  onOpenAuction,
  onOpenSponsors,
  onOpenSaveModal,
}) => {
  const stadium = STADIUM_LIST.find((s) => s.id === stadiumId) ?? STADIUM_LIST[0];
  const nextStepIdx = careerSummary.roadmap.findIndex((s) => !s.done);
  const progressPct = Math.round(
    (careerSummary.completedChecks / Math.max(1, careerSummary.totalChecks)) * 100
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-10">
      {/* Subtle atmospheric top & bottom scrims so live 3D stadium dominates the center */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-56 bg-gradient-to-b from-[#050911]/95 via-[#050911]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 w-[640px] h-48 bg-[radial-gradient(ellipse_at_top_left,rgba(5,9,17,0.92)_0%,rgba(5,9,17,0.55)_55%,transparent_80%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-80 bg-gradient-to-t from-[#050911]/96 via-[#050911]/78 to-transparent"
      />

      {/* Upper-Left Broadcast Brand Crest */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-2.5">
          <div className="flex items-center gap-3.5">
            <svg
              width="52"
              height="52"
              viewBox="0 0 48 48"
              fill="none"
              aria-hidden="true"
              className="shrink-0 drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <path
                d="M24 3L42 10.5V23.5C42 33.8 34.4 42.2 24 45C13.6 42.2 6 33.8 6 23.5V10.5L24 3Z"
                fill="#0b1422"
                stroke="#e2a83b"
                strokeWidth="2.5"
              />
              <rect x="17.5" y="15" width="2.8" height="20" rx="1" fill="#f2efe9" />
              <rect x="22.6" y="15" width="2.8" height="20" rx="1" fill="#f2efe9" />
              <rect x="27.7" y="15" width="2.8" height="20" rx="1" fill="#f2efe9" />
              <rect x="17.5" y="12.5" width="6" height="2.2" rx="1" fill="#e2a83b" />
              <rect x="24.5" y="12.5" width="6" height="2.2" rx="1" fill="#e2a83b" />
              <circle cx="34.5" cy="29.5" r="4.5" fill="#d63a3a" stroke="#f8fafc" strokeWidth="1" />
            </svg>
            <div>
              <h1 className="font-broadcast text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-wide text-slate-50 leading-none drop-shadow-[0_3px_14px_rgba(0,0,0,0.75)]">
                CRICKET MANAGER
              </h1>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.26em] text-[#e2a83b] mt-1">
                ULTIMATE EDITION · BHARAT PREMIER CRICKET LEAGUE
              </p>
            </div>
          </div>
          <div className="inline-flex flex-wrap items-center gap-2 text-xs text-slate-200 bg-[#070d16]/80 border border-white/12 rounded-md px-3 py-1.5 backdrop-blur-sm">
            <span className="font-bold text-slate-50">{careerSummary.franchiseName}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Season {careerSummary.season}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-emerald-300 font-mono font-semibold tabular-nums">
              {formatRupeesFromLakhs(careerSummary.cashLakhs)}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300">
              {stadium.name} ({formatIndianNumber(stadium.capacity)})
            </span>
          </div>
        </div>
      </div>

      {/* Bottom: Start Roadmap + Primary Career Actions (NO Match Creator) */}
      <div className="pointer-events-auto relative z-10 w-full max-w-6xl space-y-4">
        {/* Interactive Launch Roadmap */}
        <section
          aria-label="Career launch roadmap"
          className="bg-[#080f19]/90 border border-white/14 rounded-xl p-4 sm:p-5 backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#e2a83b]">
                Season {careerSummary.season} Roadmap
              </p>
              <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-slate-50 leading-tight">
                {careerSummary.unlocked
                  ? 'All Pre-Season Steps Complete — Ready for Match Day'
                  : 'Your Path From Franchise Launch to Opening Match'}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right tabular-nums">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Readiness</div>
                <div className="font-mono text-sm font-bold text-[#e2a83b]">
                  {careerSummary.completedChecks}/{careerSummary.totalChecks} checks · {progressPct}%
                </div>
              </div>
              <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden hidden sm:block">
                <div
                  className="h-full bg-gradient-to-r from-[#e2a83b] to-emerald-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {careerSummary.roadmap.map((step, idx) => {
              const isNext = !step.done && idx === nextStepIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  data-testid={`roadmap-step-${step.id}`}
                  onClick={() => onOpenCareer(step.targetSection)}
                  className={`group text-left rounded-lg border p-3 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    step.done
                      ? 'bg-emerald-950/35 border-emerald-500/40 hover:bg-emerald-900/40'
                      : isNext
                        ? 'bg-[#1f1708]/95 border-[#e2a83b] shadow-[0_0_0_1px_rgba(226,168,59,0.28)] hover:bg-[#2b1f09]'
                        : 'bg-[#0e1726]/85 border-white/10 hover:border-white/25 hover:bg-[#142033]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                        step.done
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : isNext
                            ? 'bg-[#e2a83b] text-[#090d14]'
                            : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      0{step.stepNumber}
                    </span>
                    {step.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : isNext ? (
                      <span className="text-[10px] font-extrabold tracking-widest text-[#e2a83b]">
                        NEXT
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300 shrink-0" />
                    )}
                  </div>
                  <div>
                    <div
                      className={`text-sm font-bold leading-snug ${
                        step.done
                          ? 'text-emerald-100'
                          : isNext
                            ? 'text-white'
                            : 'text-slate-200'
                      }`}
                    >
                      {step.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {step.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Launch Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              data-testid="enter-career-btn"
              onClick={() => onOpenCareer(careerSummary.unlocked ? 'dashboard' : careerSummary.nextSection)}
              className="inline-flex items-center gap-2.5 bg-[#e2a83b] hover:bg-[#eab855] active:scale-[0.98] text-[#090d14] font-broadcast text-xl font-extrabold tracking-wider px-7 py-3 rounded-lg transition-all cursor-pointer whitespace-nowrap shadow-[0_8px_28px_rgba(226,168,59,0.28)]"
            >
              <Play className="w-4 h-4 fill-current" />
              {careerSummary.unlocked
                ? 'Enter Franchise HQ'
                : careerSummary.hasSave
                  ? 'Continue Roadmap'
                  : 'Start BPCL Career'}
            </button>

            <button
              type="button"
              onClick={onOpenAuction}
              className="inline-flex items-center gap-2 bg-[#142033]/95 hover:bg-[#1d2e49] text-[#e2a83b] border border-[#e2a83b]/45 text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Gavel className="w-3.5 h-3.5" />
              Mega Auction
            </button>

            <button
              type="button"
              onClick={onOpenSponsors}
              className="inline-flex items-center gap-2 bg-[#101a2a]/95 hover:bg-[#18273e] text-slate-100 border border-white/15 text-xs font-semibold uppercase tracking-wider px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              Sponsors
            </button>

            <button
              type="button"
              onClick={onOpenSaveModal}
              className="inline-flex items-center gap-2 bg-[#101a2a]/95 hover:bg-[#18273e] text-slate-200 border border-white/15 text-xs font-semibold uppercase tracking-wider px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300" />
              Saves
            </button>
          </div>

          <p className="text-[11px] text-slate-300/75 whitespace-nowrap">
            Click any roadmap step above to jump straight into that department
          </p>
        </div>
      </div>
    </div>
  );
};
