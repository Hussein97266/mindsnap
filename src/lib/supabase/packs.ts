import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StudyPackRecord } from "@/types/mindsnap";

interface StudyPackRow {
  id: string;
  user_id: string;
  title: string;
  source_type: StudyPackRecord["sourceType"];
  source_label: string;
  output_language: StudyPackRecord["outputLanguage"];
  detected_language: StudyPackRecord["detectedLanguage"];
  source_word_count: number;
  was_truncated: boolean;
  summary: StudyPackRecord["summary"];
  flashcards: StudyPackRecord["flashcards"];
  mind_map: StudyPackRecord["mindMap"];
  quiz: StudyPackRecord["quiz"];
  mastered_card_ids: string[];
  review_card_ids: string[];
  last_quiz_score: StudyPackRecord["lastQuizScore"] | null;
  created_at: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function generatePackUuid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function ensureValidPackUuid(pack: StudyPackRecord): StudyPackRecord {
  if (isValidUuid(pack.id)) return pack;
  return { ...pack, id: generatePackUuid() };
}

function rowToRecord(row: StudyPackRow): StudyPackRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    title: row.title,
    sourceType: row.source_type,
    sourceLabel: row.source_label,
    outputLanguage: row.output_language,
    detectedLanguage: row.detected_language,
    sourceWordCount: row.source_word_count,
    wasTruncated: row.was_truncated,
    summary: row.summary,
    flashcards: row.flashcards,
    mindMap: row.mind_map,
    quiz: row.quiz,
    masteredCardIds: row.mastered_card_ids ?? [],
    reviewCardIds: row.review_card_ids ?? [],
    syncedToCloud: true,
    ...(row.last_quiz_score ? { lastQuizScore: row.last_quiz_score } : {}),
  };
}

function recordToRow(pack: StudyPackRecord, userId: string) {
  return {
    id: pack.id,
    user_id: userId,
    title: pack.title,
    source_type: pack.sourceType,
    source_label: pack.sourceLabel,
    output_language: pack.outputLanguage,
    detected_language: pack.detectedLanguage,
    source_word_count: pack.sourceWordCount,
    was_truncated: pack.wasTruncated,
    summary: pack.summary,
    flashcards: pack.flashcards,
    mind_map: pack.mindMap,
    quiz: pack.quiz,
    mastered_card_ids: pack.masteredCardIds,
    review_card_ids: pack.reviewCardIds,
    last_quiz_score: pack.lastQuizScore ?? null,
    created_at: pack.createdAt,
  };
}

export async function fetchCloudStudyPacks(): Promise<StudyPackRecord[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from("study_packs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return (data as StudyPackRow[]).map(rowToRecord);
}

export async function syncCloudStudyPack(pack: StudyPackRecord): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;

  const normalized = ensureValidPackUuid(pack);
  const { error } = await supabase
    .from("study_packs")
    .upsert(recordToRow(normalized, userData.user.id));

  return !error;
}

export async function syncMultipleCloudPacks(
  packs: StudyPackRecord[]
): Promise<StudyPackRecord[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || packs.length === 0) return [];

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const normalized = packs.map(ensureValidPackUuid);
  const rows = normalized.map((p) => recordToRow(p, userData.user!.id));

  const { error } = await supabase.from("study_packs").upsert(rows);
  if (error) return [];

  return normalized.map((p) => ({ ...p, syncedToCloud: true }));
}

export async function deleteCloudStudyPack(id: string): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;
  if (!isValidUuid(id)) return false;

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;

  const { error } = await supabase.from("study_packs").delete().eq("id", id);
  return !error;
}

export async function clearCloudStudyPacks(): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;

  const { error } = await supabase
    .from("study_packs")
    .delete()
    .eq("user_id", userData.user.id);
  return !error;
}

export function mergeCloudAndLocalPacks(
  cloudPacks: StudyPackRecord[],
  localPacks: StudyPackRecord[]
): StudyPackRecord[] {
  const byId = new Map<string, StudyPackRecord>();

  for (const local of localPacks) {
    byId.set(local.id, { ...local, syncedToCloud: false });
  }

  for (const cloud of cloudPacks) {
    const existingLocal = byId.get(cloud.id);
    if (!existingLocal) {
      byId.set(cloud.id, { ...cloud, syncedToCloud: true });
      continue;
    }
    // Preserve richer progress if local progress is ahead
    const mergedMastered = Array.from(
      new Set([...cloud.masteredCardIds, ...existingLocal.masteredCardIds])
    );
    const mergedReview = Array.from(
      new Set([...cloud.reviewCardIds, ...existingLocal.reviewCardIds])
    ).filter((id) => !mergedMastered.includes(id));

    byId.set(cloud.id, {
      ...cloud,
      masteredCardIds: mergedMastered,
      reviewCardIds: mergedReview,
      lastQuizScore: existingLocal.lastQuizScore ?? cloud.lastQuizScore,
      syncedToCloud: true,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
