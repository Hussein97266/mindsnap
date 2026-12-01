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
    ...(row.last_quiz_score ? { lastQuizScore: row.last_quiz_score } : {}),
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

  const { error } = await supabase.from("study_packs").upsert({
    id: pack.id,
    user_id: userData.user.id,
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
  });

  return !error;
}

export async function deleteCloudStudyPack(id: string): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;

  const { error } = await supabase.from("study_packs").delete().eq("id", id);
  return !error;
}
