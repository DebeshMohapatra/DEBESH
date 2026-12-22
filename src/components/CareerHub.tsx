import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Dumbbell,
  Gavel,
  Globe2,
  Handshake,
  History,
  LayoutDashboard,
  Lock,
  Newspaper,
  Play,
  Save,
  Search,
  Settings,
  Shield,
  Shirt,
  ShoppingBag,
  Sliders,
  Ticket,
  Tv,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AutoAuctionStrategy, canPlayCompetitiveMatch } from '../game/careerEngine';
import {
  CareerNavSection,
  CareerState,
  CoachingPhilosophy,
  CommercialPhilosophy,
  FranchiseProfile,
  KitDesign,
  ManagerProfile,
  RecruitmentPhilosophy,
} from '../game/careerTypes';
import { formatRupeesFromLakhs } from '../game/formatters';
import { StadiumId, TacticalOrders } from '../game/types';
import { BpclAuctionView } from './BpclAuctionView';
import {
  CommercialOpsView,
  FinanceLedgerView,
  KitRoomView,
  PlayerCommercialsView,
  SponsorshipView,
} from './CommercialAndFinanceViews';
import { FranchiseSetupView } from './FranchiseSetupView';
import {
  SquadView,
  StaffView,
  TacticsView,
  TrainingPreSeasonView,
} from './SquadAndPreSeasonViews';
import {
  AnalyticsView,
  CareerProgressionView,
  CompetitionsView,
  DashboardView,
  FixturesView,
  HistoryView,
  NewsView,
  ScoutingView,
  SettingsView,
} from './WorldAndCareerViews';

interface CareerHubProps {
  career: CareerState;
  onSelectSection: (s: CareerNavSection) => void;
  onEstablishFranchise: (input: {
    managerName: string;
    managerNationality: string;
    managerAge: number;
    managerBackground: ManagerProfile['background'];
    coachingPhilosophy: CoachingPhilosophy;
    franchiseName: string;
    city: string;
    shortName: string;
    primaryColor: string;
    secondaryColor: string;
    badgeIcon: FranchiseProfile['badgeIcon'];
    stadiumId: StadiumId;
    commercialPhilosophy: CommercialPhilosophy;
    recruitmentPhilosophy: RecruitmentPhilosophy;
    objective: FranchiseProfile['objective'];
  }) => void;
  onHireStaff: (staffId: string) => void;
  onSignSponsor: (dealId: string) => void;
  onUpdateKit: (patch: Partial<KitDesign>) => void;
  onSetScoutingTarget: (playerId: string, priority: 'none' | 'watch' | 'high', maxBidLakhs?: number) => void;
  onMarkAuctionPrepared: () => void;
  onAuctionBid: (jumpLakhs?: number) => void;
  onAuctionAiCounter: () => void;
  onAuctionFinalizeLot: () => void;
  onStepAutoAuction: (strategy: AutoAuctionStrategy) => void;
  onFastCompleteAuction: (strategy: AutoAuctionStrategy) => void;
  onSignFreeAgent: (playerId: string, kind: 'free-agent' | 'academy') => void;
  onAutoCompleteSquad: () => void;
  onAutoSelectXI: () => void;
  onToggleXI: (playerId: string) => void;
  onSetLeadership: (captainId: string | null, viceCaptainId: string | null) => void;
  onFinaliseContracts: () => void;
  onUpdateTactics: (patch: Partial<TacticalOrders>) => void;
  onRunPreSeasonActivity: (act: keyof CareerState['preSeason']['completedActivities']) => void;
  onCompleteAllPreSeason: () => void;
  onSetPreSeasonIntensity: (intensity: CareerState['preSeason']['trainingIntensity']) => void;
  onUpdateTicketPrice: (price: number) => void;
  onUpdateMerchIndex: (idx: number) => void;
  onSimRound: (round: number) => void;
  onLaunchMatch: () => void;
  onOpenSaveModal: () => void;
  onReturnTitle: () => void;
}

const NAV_GROUPS: {
  label: string;
  items: { id: CareerNavSection; label: string; Icon: React.FC<{ className?: string }> }[];
}[] = [
  {
    label: 'Command',
    items: [
      { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
      { id: 'franchise', label: 'Franchise Setup', Icon: Shield },
      { id: 'career', label: 'Career Path', Icon: Briefcase },
      { id: 'fixtures', label: 'Fixtures', Icon: Calendar },
      { id: 'competitions', label: 'Competitions', Icon: Globe2 },
    ],
  },
  {
    label: 'Squad & Cricket',
    items: [
      { id: 'auction', label: 'Mega Auction', Icon: Gavel },
      { id: 'squad', label: 'Squad & XI', Icon: Users },
      { id: 'tactics', label: 'Tactics', Icon: Sliders },
      { id: 'training', label: 'Pre-Season', Icon: Dumbbell },
      { id: 'staff', label: 'Staff', Icon: UserCheck },
      { id: 'scouting', label: 'Scouting', Icon: Search },
      { id: 'recruitment', label: 'Free Agents', Icon: UserPlus },
    ],
  },
  {
    label: 'Commercial & Finance',
    items: [
      { id: 'finance', label: 'Ledger & Cash', Icon: Wallet },
      { id: 'sponsorship', label: 'Sponsors (9)', Icon: Handshake },
      { id: 'player-commercials', label: 'Endorsements', Icon: Award },
      { id: 'kit-room', label: 'Kit Room', Icon: Shirt },
      { id: 'equipment', label: 'Equipment', Icon: Activity },
      { id: 'ticketing', label: 'Ticketing', Icon: Ticket },
      { id: 'merchandise', label: 'Merchandise', Icon: ShoppingBag },
      { id: 'media-rights', label: 'Media Rights', Icon: Tv },
      { id: 'stadium', label: 'Stadium', Icon: Building2 },
      { id: 'ownership', label: 'Ownership', Icon: Briefcase },
    ],
  },
  {
    label: 'World & Media',
    items: [
      { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
      { id: 'news', label: 'Press & Buzz', Icon: Newspaper },
      { id: 'history', label: 'History', Icon: History },
      { id: 'settings', label: 'Settings', Icon: Settings },
    ],
  },
];

export const CareerHub: React.FC<CareerHubProps> = (props) => {
  const { career } = props;
  const [lockModalOpen, setLockModalOpen] = useState(false);

  const lockCheck = canPlayCompetitiveMatch(career);

  const handleAttemptPlayMatch = () => {
    if (!lockCheck.unlocked) {
      setLockModalOpen(true);
      return;
    }
    props.onLaunchMatch();
  };

  const sectionTitle =
    NAV_GROUPS.flatMap((g) => g.items).find((it) => it.id === career.activeSection)?.label ??
    'Dashboard';

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080d14] text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 shrink-0 bg-[#0a1019] border-b border-white/10 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded-lg border flex items-center justify-center font-broadcast font-extrabold text-xs text-white shrink-0"
            style={{
              backgroundColor: career.franchise.primaryColor,
              borderColor: career.franchise.secondaryColor,
            }}
          >
            {career.franchise.shortName}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-50 truncate leading-tight">
              {career.franchise.name} · <span className="text-[#e2a83b]">{sectionTitle}</span>
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate">
              {career.currentDateIso} · Season {career.season} · Stage: {career.stage.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 bg-[#111b2a] border border-white/10 rounded-lg px-3 py-1.5 text-xs tabular-nums">
            <span className="text-slate-400">Cash</span>
            <span className="font-mono font-bold text-emerald-300">
              {formatRupeesFromLakhs(career.franchise.operatingBudgetLakhs)}
            </span>
          </div>
          <button
            type="button"
            data-testid="open-save-modal-btn"
            onClick={props.onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-sky-300" />
            Save
          </button>
          <button
            type="button"
            data-testid="topbar-play-match-btn"
            onClick={handleAttemptPlayMatch}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              lockCheck.unlocked
                ? 'bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14]'
                : 'bg-[#1f1912] hover:bg-[#2a2117] text-amber-300 border border-amber-500/45'
            }`}
          >
            {lockCheck.unlocked ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Play Match
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" /> Locked ({lockCheck.incomplete.length})
              </>
            )}
          </button>
        </div>
      </header>

      {/* Body: Left Rail + Main Content */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <aside className="w-52 lg:w-56 shrink-0 bg-[#0a1019] border-r border-white/10 overflow-y-auto cm-scroll p-2.5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map(({ id, label, Icon }) => {
                  const active = career.activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-nav={id}
                      onClick={() => props.onSelectSection(id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e2a83b] text-[#090d14]'
                          : 'text-slate-300 hover:bg-white/[0.06]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <main className="flex-1 overflow-y-auto cm-scroll p-4 lg:p-6">
          <div className="max-w-6xl mx-auto">
            {career.activeSection === 'dashboard' && (
              <DashboardView
                career={career}
                onJump={props.onSelectSection}
                onAttemptPlayMatch={handleAttemptPlayMatch}
              />
            )}
            {career.activeSection === 'franchise' && (
              <FranchiseSetupView
                career={career}
                onEstablish={props.onEstablishFranchise}
                onJumpToSection={props.onSelectSection}
              />
            )}
            {(career.activeSection === 'auction' || career.activeSection === 'recruitment') && (
              <BpclAuctionView
                career={career}
                onSetScoutingTarget={props.onSetScoutingTarget}
                onMarkPrepared={props.onMarkAuctionPrepared}
                onBid={props.onAuctionBid}
                onAiCounter={props.onAuctionAiCounter}
                onFinalizeLot={props.onAuctionFinalizeLot}
                onStepAutoAuction={props.onStepAutoAuction}
                onFastCompleteAuction={props.onFastCompleteAuction}
                onSignFreeAgent={props.onSignFreeAgent}
                onAutoCompleteSquad={props.onAutoCompleteSquad}
                onJumpToSection={props.onSelectSection}
              />
            )}
            {career.activeSection === 'squad' && (
              <SquadView
                career={career}
                onAutoCompleteSquad={props.onAutoCompleteSquad}
                onAutoSelectXI={props.onAutoSelectXI}
                onToggleXI={props.onToggleXI}
                onSetLeadership={props.onSetLeadership}
                onFinaliseContracts={props.onFinaliseContracts}
                onJumpToSection={props.onSelectSection}
              />
            )}
            {career.activeSection === 'staff' && (
              <StaffView career={career} onHireStaff={props.onHireStaff} />
            )}
            {career.activeSection === 'tactics' && (
              <TacticsView tactics={career.tactics} onUpdateTactics={props.onUpdateTactics} />
            )}
            {career.activeSection === 'training' && (
              <TrainingPreSeasonView
                career={career}
                onRunActivity={props.onRunPreSeasonActivity}
                onCompleteAllQuick={props.onCompleteAllPreSeason}
                onSetIntensity={props.onSetPreSeasonIntensity}
              />
            )}
            {career.activeSection === 'finance' && <FinanceLedgerView career={career} />}
            {career.activeSection === 'sponsorship' && (
              <SponsorshipView career={career} onSignSponsor={props.onSignSponsor} />
            )}
            {career.activeSection === 'player-commercials' && (
              <PlayerCommercialsView career={career} />
            )}
            {career.activeSection === 'kit-room' && (
              <KitRoomView career={career} onUpdateKit={props.onUpdateKit} />
            )}
            {(career.activeSection === 'equipment' ||
              career.activeSection === 'ticketing' ||
              career.activeSection === 'merchandise' ||
              career.activeSection === 'media-rights' ||
              career.activeSection === 'stadium' ||
              career.activeSection === 'ownership') && (
              <CommercialOpsView
                mode={career.activeSection}
                career={career}
                onUpdateTicketPrice={props.onUpdateTicketPrice}
                onUpdateMerchIndex={props.onUpdateMerchIndex}
              />
            )}
            {career.activeSection === 'career' && <CareerProgressionView career={career} />}
            {career.activeSection === 'fixtures' && (
              <FixturesView
                career={career}
                onSimRound={props.onSimRound}
                onAttemptPlayMatch={handleAttemptPlayMatch}
              />
            )}
            {career.activeSection === 'competitions' && <CompetitionsView career={career} />}
            {career.activeSection === 'scouting' && <ScoutingView career={career} />}
            {career.activeSection === 'analytics' && <AnalyticsView career={career} />}
            {career.activeSection === 'news' && <NewsView career={career} />}
            {career.activeSection === 'history' && <HistoryView career={career} />}
            {career.activeSection === 'settings' && (
              <SettingsView
                career={career}
                onOpenSaveModal={props.onOpenSaveModal}
                onReturnTitle={props.onReturnTitle}
              />
            )}
          </div>
        </main>
      </div>

      {/* Match Lock Explanation Modal */}
      {lockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Competitive Match Locked"
        >
          <div className="w-full max-w-lg bg-[#0a1019] border border-amber-500/45 rounded-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                  Match Registration Gate
                </p>
                <h2 className="font-broadcast text-3xl font-bold text-slate-50">
                  First Competitive Match Locked
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLockModalOpen(false)}
                className="p-1.5 rounded bg-[#111b2a] border border-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Complete the following mandatory team-building requirements before taking the field in BPCL Season {career.season}:
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto cm-scroll">
              {lockCheck.incomplete.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-[#111b2a] border border-white/10 rounded-lg p-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-100">{item.label}</div>
                    <div className="text-[10px] text-slate-400">{item.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      props.onSelectSection(item.targetSection);
                      setLockModalOpen(false);
                    }}
                    className="px-3 py-1 rounded bg-[#e2a83b] text-[#090d14] text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    Go Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
