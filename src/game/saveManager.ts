import { CAREER_SCHEMA_VERSION, createInitialCareerState } from './careerEngine';
import { CareerState } from './careerTypes';

const SLOT_PREFIX = 'cricket_manager_career_slot_v2_';
const ACTIVE_SLOT_KEY = 'cricket_manager_active_slot_v2';

export interface SaveSlotMeta {
  slotId: number;
  exists: boolean;
  franchiseName?: string;
  managerName?: string;
  season?: number;
  stage?: string;
  lastSavedIso?: string;
}

export function getActiveSlotId(): number {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    const n = raw ? parseInt(raw, 10) : 1;
    return n >= 1 && n <= 3 ? n : 1;
  } catch {
    return 1;
  }
}

export function saveCareer(state: CareerState, slotId?: number): CareerState {
  const targetSlot = slotId ?? state.saveSlotId ?? getActiveSlotId();
  const stamped: CareerState = {
    ...state,
    saveSlotId: targetSlot,
    schemaVersion: CAREER_SCHEMA_VERSION,
    lastSavedIso: new Date().toISOString(),
  };
  try {
    localStorage.setItem(`${SLOT_PREFIX}${targetSlot}`, JSON.stringify(stamped));
    localStorage.setItem(ACTIVE_SLOT_KEY, String(targetSlot));
  } catch {
    // ignore storage quota errors
  }
  return stamped;
}

export function loadCareer(slotId?: number): CareerState | null {
  const target = slotId ?? getActiveSlotId();
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${target}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.franchise || !parsed.ledger) return null;
    // Safe forward migration
    return migrateCareerState(parsed, target);
  } catch {
    return null;
  }
}

function migrateCareerState(parsed: Partial<CareerState>, slotId: number): CareerState {
  const base = createInitialCareerState(slotId);
  return {
    ...base,
    ...parsed,
    schemaVersion: CAREER_SCHEMA_VERSION,
    saveSlotId: slotId,
    manager: { ...base.manager, ...(parsed.manager ?? {}) },
    franchise: {
      ...base.franchise,
      ...(parsed.franchise ?? {}),
      kit: { ...base.franchise.kit, ...(parsed.franchise?.kit ?? {}) },
    },
    preSeason: {
      ...base.preSeason,
      ...(parsed.preSeason ?? {}),
      completedActivities: {
        ...base.preSeason.completedActivities,
        ...(parsed.preSeason?.completedActivities ?? {}),
      },
    },
    ledger: {
      ...base.ledger,
      ...(parsed.ledger ?? {}),
      recordedIds: { ...(parsed.ledger?.recordedIds ?? {}) },
      entries: Array.isArray(parsed.ledger?.entries) ? parsed.ledger!.entries : [],
    },
    tactics: { ...base.tactics, ...(parsed.tactics ?? {}) },
  };
}

export function listSaveSlots(): SaveSlotMeta[] {
  return [1, 2, 3].map((slotId) => {
    const loaded = loadCareer(slotId);
    if (!loaded) return { slotId, exists: false };
    return {
      slotId,
      exists: true,
      franchiseName: loaded.franchise.name,
      managerName: loaded.manager.name || 'Unassigned',
      season: loaded.season,
      stage: loaded.stage,
      lastSavedIso: loaded.lastSavedIso,
    };
  });
}

export function deleteCareerSlot(slotId: number): void {
  try {
    localStorage.removeItem(`${SLOT_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}
