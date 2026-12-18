import type { StudyPackRecord, UILanguage } from "@/types/mindsnap";

const PACKS_STORAGE_KEY = "mindsnap_packs_v1";
const UI_LANG_STORAGE_KEY = "mindsnap_ui_lang_v1";
const AUTO_SYNC_STORAGE_KEY = "mindsnap_auto_sync_v1";
const MAX_LOCAL_PACKS = 50;

const EMPTY_PACKS: StudyPackRecord[] = [];
const listeners = new Set<() => void>();

let cachedPacksRaw: string | null = null;
let cachedPacksList: StudyPackRecord[] = EMPTY_PACKS;
let storageEventBound = false;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeLocalStore(listener: () => void): () => void {
  listeners.add(listener);

  if (isBrowser() && !storageEventBound) {
    storageEventBound = true;
    window.addEventListener("storage", (e) => {
      if (
        e.key === PACKS_STORAGE_KEY ||
        e.key === UI_LANG_STORAGE_KEY ||
        e.key === AUTO_SYNC_STORAGE_KEY ||
        e.key === null
      ) {
        notifyListeners();
      }
    });
  }

  return () => {
    listeners.delete(listener);
  };
}

export function getServerUiLangSnapshot(): UILanguage {
  return "ar";
}

export function loadUiLanguage(): UILanguage {
  if (!isBrowser()) return "ar";
  try {
    const val = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    return val === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export function saveUiLanguage(lang: UILanguage): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  notifyListeners();
}

export function getServerAutoSyncSnapshot(): boolean {
  return true;
}

export function loadAutoSyncPreference(): boolean {
  if (!isBrowser()) return true;
  try {
    const val = window.localStorage.getItem(AUTO_SYNC_STORAGE_KEY);
    return val !== "false";
  } catch {
    return true;
  }
}

export function saveAutoSyncPreference(enabled: boolean): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(AUTO_SYNC_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore
  }
  notifyListeners();
}

export function getServerPacksSnapshot(): StudyPackRecord[] {
  return EMPTY_PACKS;
}

export function loadLocalPacks(): StudyPackRecord[] {
  if (!isBrowser()) return EMPTY_PACKS;
  try {
    const raw = window.localStorage.getItem(PACKS_STORAGE_KEY);
    if (!raw) {
      cachedPacksRaw = null;
      cachedPacksList = EMPTY_PACKS;
      return EMPTY_PACKS;
    }
    if (raw === cachedPacksRaw) {
      return cachedPacksList;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedPacksRaw = raw;
      cachedPacksList = EMPTY_PACKS;
      return EMPTY_PACKS;
    }
    const valid = parsed.filter(
      (item): item is StudyPackRecord =>
        Boolean(item && typeof item === "object" && typeof item.id === "string")
    );
    cachedPacksRaw = raw;
    cachedPacksList = valid;
    return valid;
  } catch {
    return EMPTY_PACKS;
  }
}

function persistPacks(packs: StudyPackRecord[]): void {
  if (!isBrowser()) return;
  const trimmed = packs.slice(0, MAX_LOCAL_PACKS);
  try {
    const serialized = JSON.stringify(trimmed);
    window.localStorage.setItem(PACKS_STORAGE_KEY, serialized);
    cachedPacksRaw = serialized;
    cachedPacksList = trimmed;
  } catch {
    try {
      const fallback = trimmed.slice(0, Math.max(5, Math.floor(trimmed.length / 2)));
      const serialized = JSON.stringify(fallback);
      window.localStorage.setItem(PACKS_STORAGE_KEY, serialized);
      cachedPacksRaw = serialized;
      cachedPacksList = fallback;
    } catch {
      // Ignore unrecoverable storage quota error
    }
  }
  notifyListeners();
}

export function saveAllLocalPacks(packs: StudyPackRecord[]): StudyPackRecord[] {
  persistPacks(packs);
  return loadLocalPacks();
}

export function saveLocalPack(pack: StudyPackRecord): StudyPackRecord[] {
  const existing = loadLocalPacks().filter((item) => item.id !== pack.id);
  const next = [pack, ...existing].slice(0, MAX_LOCAL_PACKS);
  persistPacks(next);
  return next;
}

export function updateLocalPackProgress(
  id: string,
  patch: Partial<
    Pick<
      StudyPackRecord,
      "masteredCardIds" | "reviewCardIds" | "lastQuizScore" | "syncedToCloud" | "subject"
    >
  >
): StudyPackRecord[] {
  const packs = loadLocalPacks();
  const next = packs.map((pack) =>
    pack.id === id ? { ...pack, ...patch } : pack
  );
  persistPacks(next);
  return next;
}

export function deleteLocalPack(id: string): StudyPackRecord[] {
  const next = loadLocalPacks().filter((pack) => pack.id !== id);
  persistPacks(next);
  return next;
}

export function clearLocalPacks(): StudyPackRecord[] {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(PACKS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  cachedPacksRaw = null;
  cachedPacksList = EMPTY_PACKS;
  notifyListeners();
  return EMPTY_PACKS;
}
