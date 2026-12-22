import {
  CameraAngle,
  GraphicsQuality,
  MatchHighlightSummary,
  TimeOfDay,
  WeatherCondition,
} from './types';

export interface UserPreferences {
  graphicsQuality: GraphicsQuality;
  cameraMode: CameraAngle;
  muted: boolean;
  volume: number;
  lastStadiumId?: string;
  lastTimeOfDay?: TimeOfDay;
  lastWeather?: WeatherCondition;
}

const PREFS_KEY = 'cricket_manager_ultimate_prefs_v1';
const HIGHLIGHTS_KEY = 'cricket_manager_ultimate_highlights_v1';

export const DEFAULT_PREFS: UserPreferences = {
  graphicsQuality: 'HIGH',
  cameraMode: 'auto',
  muted: false,
  volume: 0.72,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFS,
      ...parsed,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

export function loadHighlightArchive(): MatchHighlightSummary[] {
  try {
    const raw = localStorage.getItem(HIGHLIGHTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function saveHighlightSummary(summary: MatchHighlightSummary): void {
  try {
    const existing = loadHighlightArchive().filter((m) => m.matchId !== summary.matchId);
    const updated = [summary, ...existing].slice(0, 8);
    localStorage.setItem(HIGHLIGHTS_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }
}
