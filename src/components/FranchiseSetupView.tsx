import React, { useState } from 'react';
import { Award, CheckCircle2, Crown, Flame, Shield, Zap } from 'lucide-react';
import { INDIAN_CITY_PRESETS } from '../game/careerData';
import {
  CareerState,
  CoachingPhilosophy,
  CommercialPhilosophy,
  FranchiseProfile,
  ManagerProfile,
  RecruitmentPhilosophy,
} from '../game/careerTypes';
import { STADIUM_LIST } from '../game/data';
import { formatRupeesFromLakhs } from '../game/formatters';
import { StadiumId } from '../game/types';

interface FranchiseSetupViewProps {
  career: CareerState;
  onEstablish: (input: {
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
  onJumpToSection: (section: CareerState['activeSection']) => void;
}

const BADGE_OPTIONS: { key: FranchiseProfile['badgeIcon']; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { key: 'crown', label: 'Crown', Icon: Crown },
  { key: 'shield', label: 'Shield', Icon: Shield },
  { key: 'flame', label: 'Flame', Icon: Flame },
  { key: 'bolt', label: 'Bolt', Icon: Zap },
  { key: 'lion', label: 'Royals', Icon: Award },
  { key: 'eagle', label: 'Hawks', Icon: Shield },
];

export const FranchiseSetupView: React.FC<FranchiseSetupViewProps> = ({
  career,
  onEstablish,
  onJumpToSection,
}) => {
  const [managerName, setManagerName] = useState(career.manager.name || 'Aarav Kulkarni');
  const [managerNationality, setManagerNationality] = useState(career.manager.nationality || 'India');
  const [managerAge, setManagerAge] = useState(career.manager.age || 34);
  const [managerBackground, setManagerBackground] = useState<ManagerProfile['background']>(career.manager.background);
  const [coachingPhilosophy, setCoachingPhilosophy] = useState<CoachingPhilosophy>(career.manager.philosophy);

  const [franchiseName, setFranchiseName] = useState(career.franchise.name);
  const [city, setCity] = useState(career.franchise.city);
  const [shortName, setShortName] = useState(career.franchise.shortName);
  const [primaryColor, setPrimaryColor] = useState(career.franchise.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(career.franchise.secondaryColor);
  const [badgeIcon, setBadgeIcon] = useState<FranchiseProfile['badgeIcon']>(career.franchise.badgeIcon);
  const [stadiumId, setStadiumId] = useState<StadiumId>(career.franchise.stadiumId);
  const [commercialPhilosophy, setCommercialPhilosophy] = useState<CommercialPhilosophy>(
    career.franchise.commercialPhilosophy
  );
  const [recruitmentPhilosophy, setRecruitmentPhilosophy] = useState<RecruitmentPhilosophy>(
    career.franchise.recruitmentPhilosophy
  );
  const [objective, setObjective] = useState<FranchiseProfile['objective']>(career.franchise.objective);
  const [savedNotice, setSavedNotice] = useState(false);

  const applyPreset = (preset: (typeof INDIAN_CITY_PRESETS)[number]) => {
    setCity(preset.city);
    setShortName(preset.abbr);
    setStadiumId(preset.stadiumId);
    setPrimaryColor(preset.primary);
    setSecondaryColor(preset.secondary);
    setFranchiseName(`${preset.city} Royals`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEstablish({
      managerName: managerName.trim() || 'Head Coach',
      managerNationality: managerNationality.trim() || 'India',
      managerAge,
      managerBackground,
      coachingPhilosophy,
      franchiseName: franchiseName.trim() || 'Deccan Royals',
      city: city.trim() || 'Pune',
      shortName: shortName.trim().toUpperCase().slice(0, 4) || 'DCR',
      primaryColor,
      secondaryColor,
      badgeIcon,
      stadiumId,
      commercialPhilosophy,
      recruitmentPhilosophy,
      objective,
    });
    setSavedNotice(true);
  };

  const SelectedBadge = BADGE_OPTIONS.find((b) => b.key === badgeIcon)?.Icon ?? Crown;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Live Brand Preview Banner */}
      <div
        className="rounded-xl border border-white/15 p-5 flex flex-wrap items-center justify-between gap-4"
        style={{
          background: `linear-gradient(125deg, ${primaryColor}55 0%, #0a1019 62%)`,
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl border-2 flex items-center justify-center shrink-0"
            style={{ backgroundColor: primaryColor, borderColor: secondaryColor }}
          >
            <SelectedBadge className="w-7 h-7 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e2a83b]">
              BPCL Franchise Identity · {city}
            </p>
            <h2 className="font-broadcast text-3xl font-extrabold text-slate-50 leading-none mt-1">
              {franchiseName || 'Your Franchise'}{' '}
              <span className="font-mono text-base font-bold text-[#e2a83b]">({shortName || 'BPC'})</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Manager: {managerName || 'Unassigned'} · {managerNationality} · Operating Reserve{' '}
              <span className="tabular-nums text-emerald-300 font-semibold">
                {formatRupeesFromLakhs(career.franchise.operatingBudgetLakhs)}
              </span>{' '}
              · Auction Purse{' '}
              <span className="tabular-nums text-[#e2a83b] font-semibold">
                {formatRupeesFromLakhs(career.franchise.auctionBudgetLakhs)}
              </span>
            </p>
          </div>
        </div>
        {career.franchise.established && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/70 border border-emerald-500/35 px-3 py-1.5 rounded-lg">
            <CheckCircle2 className="w-4 h-4" />
            Franchise Registered
          </div>
        )}
      </div>

      {/* Indian City Presets */}
      <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Quick Indian Franchise Presets
        </h3>
        <div className="flex flex-wrap gap-2">
          {INDIAN_CITY_PRESETS.map((preset) => (
            <button
              key={preset.city}
              type="button"
              onClick={() => applyPreset(preset)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111b2a] hover:bg-[#19283d] border border-white/10 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <span
                className="w-3 h-3 rounded-full border border-white/30"
                style={{ backgroundColor: preset.primary }}
              />
              {preset.city} ({preset.abbr})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Manager Identity */}
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4 space-y-3">
          <h3 className="font-broadcast text-xl font-bold text-slate-50 border-b border-white/10 pb-2">
            1. Manager Identity
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Manager Name</span>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                required
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
                placeholder="e.g. Aarav Kulkarni"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Nationality</span>
              <input
                type="text"
                value={managerNationality}
                onChange={(e) => setManagerNationality(e.target.value)}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Age</span>
              <input
                type="number"
                min={25}
                max={68}
                value={managerAge}
                onChange={(e) => setManagerAge(Number(e.target.value) || 34)}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100 tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Background</span>
              <select
                value={managerBackground}
                onChange={(e) => setManagerBackground(e.target.value as ManagerProfile['background'])}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
              >
                <option value="former-player">Former International</option>
                <option value="tactician">Domestic Tactician</option>
                <option value="analyst">Performance Analyst</option>
                <option value="academy-director">Academy Director</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-slate-400">Coaching Philosophy</span>
            <select
              value={coachingPhilosophy}
              onChange={(e) => setCoachingPhilosophy(e.target.value as CoachingPhilosophy)}
              className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
            >
              <option value="balanced">Balanced Tactical Control</option>
              <option value="aggressive-t20">Aggressive High-Strike T20</option>
              <option value="bowling-led">Bowling-Led Pressure Unit</option>
              <option value="youth-dev">Emerging Indian Youth Development</option>
              <option value="experienced">Seasoned Match-Winners</option>
              <option value="analytics">Analytics &amp; Matchups</option>
            </select>
          </label>
        </div>

        {/* Franchise Brand & Home Venue */}
        <div className="bg-[#0a1019] border border-white/10 rounded-xl p-4 space-y-3">
          <h3 className="font-broadcast text-xl font-bold text-slate-50 border-b border-white/10 pb-2">
            2. Franchise Brand &amp; Strategy
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-slate-400">Franchise Name</span>
              <input
                type="text"
                value={franchiseName}
                onChange={(e) => setFranchiseName(e.target.value)}
                required
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Abbreviation</span>
              <input
                type="text"
                maxLength={4}
                value={shortName}
                onChange={(e) => setShortName(e.target.value.toUpperCase())}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm font-mono text-slate-100 uppercase"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Home City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-slate-400">Home Stadium (3D Arena)</span>
              <select
                value={stadiumId}
                onChange={(e) => setStadiumId(e.target.value as StadiumId)}
                className="bg-[#111b2a] border border-white/12 rounded px-3 py-2 text-sm text-slate-100"
              >
                {STADIUM_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Primary Kit</span>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-full bg-[#111b2a] border border-white/15 rounded cursor-pointer p-0.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Accent Trim</span>
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-9 w-full bg-[#111b2a] border border-white/15 rounded cursor-pointer p-0.5"
              />
            </label>
            <label className="flex flex-col gap-1 col-span-2">
              <span className="text-[11px] font-medium text-slate-400">Crest Emblem</span>
              <div className="flex items-center gap-1.5">
                {BADGE_OPTIONS.map(({ key, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBadgeIcon(key)}
                    className={`p-2 rounded border cursor-pointer ${
                      badgeIcon === key
                        ? 'bg-[#e2a83b] border-[#e2a83b] text-[#090d14]'
                        : 'bg-[#111b2a] border-white/10 text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Recruitment Model</span>
              <select
                value={recruitmentPhilosophy}
                onChange={(e) => setRecruitmentPhilosophy(e.target.value as RecruitmentPhilosophy)}
                className="bg-[#111b2a] border border-white/12 rounded px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="balanced-value">Balanced Value</option>
                <option value="star-power">Marquee Star Power</option>
                <option value="youth-core">Youth Core</option>
                <option value="bowling-depth">Bowling Depth</option>
                <option value="all-rounders">All-Rounders</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Commercial Focus</span>
              <select
                value={commercialPhilosophy}
                onChange={(e) => setCommercialPhilosophy(e.target.value as CommercialPhilosophy)}
                className="bg-[#111b2a] border border-white/12 rounded px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="digital-first">Digital-First</option>
                <option value="mass-market">Mass Market</option>
                <option value="premium-luxury">Premium Luxury</option>
                <option value="regional-pride">Regional Pride</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Season Objective</span>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as FranchiseProfile['objective'])}
                className="bg-[#111b2a] border border-white/12 rounded px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="playoffs">Reach Playoffs</option>
                <option value="top-four">Finish Top 4</option>
                <option value="title">Win BPCL Title</option>
                <option value="youth-rebuild">Youth Rebuild</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1019] border border-white/10 rounded-xl p-4">
        <div className="text-xs text-slate-300">
          {savedNotice ? (
            <span className="text-emerald-300 font-semibold">
              Franchise established! Next mandatory steps: Sign core sponsors &amp; hire coaching staff.
            </span>
          ) : (
            <span>Establish your identity first, then complete sponsorships and coaching staff to enter the Mega Auction.</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {career.franchise.established && (
            <>
              <button
                type="button"
                onClick={() => onJumpToSection('sponsorship')}
                className="px-3.5 py-2 rounded-lg bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                Go to Sponsors
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('staff')}
                className="px-3.5 py-2 rounded-lg bg-[#162338] hover:bg-[#1f314e] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                Hire Staff
              </button>
            </>
          )}
          <button
            type="submit"
            data-testid="establish-franchise-btn"
            className="px-5 py-2.5 rounded-lg bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-broadcast text-lg font-bold tracking-wider cursor-pointer"
          >
            {career.franchise.established ? 'Update Franchise Identity' : 'Establish Franchise'}
          </button>
        </div>
      </div>
    </form>
  );
};
