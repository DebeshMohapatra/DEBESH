import { formatMeters, formatRupeesFromLakhs, formatSpeedKph } from './formatters';
import { BallEvent, MatchState, MediaItem, PlayerProfile, SponsorDeal } from './types';

const NEWSPAPERS = [
  'The Cricket Gazette',
  'Mumbai Sporting Chronicle',
  'National Wicket Daily',
  'Deccan Match Times',
];

const SOCIAL_ACCOUNTS = [
  { outlet: 'StadiumPulse', handle: '@StadiumPulseIN' },
  { outlet: 'BoundaryWatch', handle: '@BoundaryWatch' },
  { outlet: 'ClutchStats', handle: '@ClutchStatsIN' },
  { outlet: 'PavilionBuzz', handle: '@PavilionBuzz' },
];

export function generateMatchMediaItem(event: BallEvent, state: MatchState): MediaItem | null {
  const pick = <T,>(arr: T[]): T => arr[Math.abs(event.totalBallInInnings + event.runs * 7) % arr.length];
  const ovLabel = `Ov ${event.over}.${event.ball}`;
  const scoreTxt = `${event.scoreSnapshot.runs}/${event.scoreSnapshot.wickets}`;

  if (event.milestone === 'match-won') {
    const paper = pick(NEWSPAPERS);
    return {
      id: `news-${event.id}-win`,
      type: 'newspaper',
      outlet: paper,
      headline: state.resultText?.toUpperCase() ?? 'CLASSIC FINISH!',
      body: `In front of ${state.crowd.attendance.toLocaleString('en-IN')} roaring fans, drama peaked in the final moments. Final score: ${scoreTxt}.`,
      tag: 'Front Page',
      timestampLabel: 'Full Time',
      tone: 'record',
    };
  }

  if (event.milestone === 'century' || event.milestone === 'double-century' || event.milestone === 'hat-trick') {
    const paper = pick(NEWSPAPERS);
    return {
      id: `news-${event.id}-ms`,
      type: 'newspaper',
      outlet: paper,
      headline:
        event.milestone === 'hat-trick'
          ? `HAT-TRICK HERO! ${event.bowlerName} rips through the order`
          : `TON-UP SENSATION! ${event.strikerName} owns the big stage`,
      body: `At ${ovLabel} (${scoreTxt}), the stadium rose as one. ${event.commentaryEvent}`,
      tag: 'Breaking',
      timestampLabel: ovLabel,
      tone: 'record',
    };
  }

  if (event.wicketStatus) {
    const isSocial = event.totalBallInInnings % 2 === 0;
    if (isSocial) {
      const acct = pick(SOCIAL_ACCOUNTS);
      const weakNote = event.weaknessExploited
        ? ` Targeted weakness: ${event.weaknessExploited}!`
        : '';
      return {
        id: `soc-${event.id}`,
        type: 'social',
        outlet: acct.outlet,
        handle: acct.handle,
        headline: `WICKET! ${event.strikerName} departs (${event.dismissalType})`,
        body: `${event.bowlerName} delivers at ${formatSpeedKph(event.ballSpeedKph)}.${weakNote} Score now ${scoreTxt}. #CricketManager #WicketAlert`,
        tag: event.weaknessExploited ? 'Weakness Exploited' : 'Big Wicket',
        timestampLabel: ovLabel,
        tone: 'drama',
        engagement: `${(12 + (event.totalBallInInnings % 28)).toFixed(1)}K likes`,
      };
    }
    const paper = pick(NEWSPAPERS);
    return {
      id: `news-${event.id}`,
      type: 'newspaper',
      outlet: paper,
      headline: `${event.bowlerName} Breaks Through: ${event.strikerName} Gone`,
      body: `${event.weaknessExploited ? `Tactical masterclass exploiting ${event.weaknessExploited}. ` : ''}${event.dismissalText ?? ''} at ${scoreTxt}.`,
      tag: 'Match Report',
      timestampLabel: ovLabel,
      tone: 'tactical',
    };
  }

  if (event.runs === 6) {
    const acct = pick(SOCIAL_ACCOUNTS);
    const dist = formatMeters(event.ballTrajectory.distanceMeters ?? 82);
    return {
      id: `soc-${event.id}`,
      type: 'social',
      outlet: acct.outlet,
      handle: acct.handle,
      headline: `${event.clutchTriggered ? 'CLUTCH ' : ''}MASSIVE SIX · ${dist}!`,
      body: `${event.strikerName} launches ${event.bowlerName} (${event.shotType.replace(/-/g, ' ')}) into the stands! ${scoreTxt} at ${ovLabel}. #Maximum #Sixer`,
      tag: event.clutchTriggered ? 'Clutch Moment' : 'Six Alert',
      timestampLabel: ovLabel,
      tone: 'hype',
      engagement: `${(24 + (event.totalBallInInnings % 45)).toFixed(1)}K likes`,
    };
  }

  if (event.runs === 4 && event.totalBallInInnings % 2 === 1) {
    const acct = pick(SOCIAL_ACCOUNTS);
    return {
      id: `soc-${event.id}`,
      type: 'social',
      outlet: acct.outlet,
      handle: acct.handle,
      headline: `Crisp boundary from ${event.strikerName}`,
      body: `Timed to perfection off ${event.bowlerName} at ${formatSpeedKph(event.ballSpeedKph)}. ${scoreTxt} (${ovLabel}). #FourRuns`,
      tag: 'Live Pulse',
      timestampLabel: ovLabel,
      tone: 'hype',
      engagement: `${(6 + (event.totalBallInInnings % 19)).toFixed(1)}K likes`,
    };
  }

  return null;
}

export function generateAuctionMediaItem(
  player: PlayerProfile,
  franchiseName: string,
  priceLakhs: number
): MediaItem {
  const isBlockbuster = priceLakhs >= 800;
  return {
    id: `auc-${player.id}-${Date.now()}`,
    type: isBlockbuster ? 'newspaper' : 'social',
    outlet: isBlockbuster ? 'The Cricket Gazette' : 'AuctionBuzzIN',
    handle: isBlockbuster ? undefined : '@AuctionBuzzIN',
    headline: isBlockbuster
      ? `BLOCKBUSTER! ${player.name} signs for ${formatRupeesFromLakhs(priceLakhs)}`
      : `${franchiseName} snaps up ${player.shortName} for ${formatRupeesFromLakhs(priceLakhs)}`,
    body: `Clutch Rating ${player.clutchRating}/100 drove fierce bidding! ${
      player.clutchRating >= 85
        ? 'Analysts call this a championship-winning pressure buy.'
        : 'Strong squad value for the upcoming season.'
    } #IPLAuction`,
    tag: isBlockbuster ? 'Record Bid' : 'Auction Sold',
    timestampLabel: 'Auction Desk',
    tone: 'auction',
    engagement: isBlockbuster ? 'Front Page Lead' : `${(18 + (priceLakhs % 35)).toFixed(1)}K reposts`,
  };
}

export function generateSponsorMediaItem(deal: SponsorDeal, teamName: string): MediaItem {
  return {
    id: `sp-${deal.id}-${Date.now()}`,
    type: 'newspaper',
    outlet: 'Mumbai Sporting Chronicle',
    headline: `${teamName} inks ${formatRupeesFromLakhs(deal.basePayoutLakhs)} ${deal.name} deal`,
    body: `${deal.tagline} — adds performance bonuses of ${formatRupeesFromLakhs(deal.bonusPerWinLakhs)} per win and ${formatRupeesFromLakhs(deal.bonusPerSixLakhs)} per six.`,
    tag: 'Commercial Desk',
    timestampLabel: 'Breaking',
    tone: 'auction',
  };
}
