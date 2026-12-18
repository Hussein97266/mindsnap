export type UILanguage = "ar" | "en";
export type SourceType = "youtube" | "pdf" | "text";
export type OutputLanguage = "auto" | "ar" | "en";

export interface FlashcardItem {
  id: string;
  question: string;
  answer: string;
  tag?: string;
}

export interface MindMapSubNode {
  id: string;
  label: string;
  note?: string;
}

export interface MindMapBranch {
  id: string;
  label: string;
  children: MindMapSubNode[];
}

export interface MindMapData {
  root: string;
  branches: MindMapBranch[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudyPackContent {
  title: string;
  detectedLanguage: "ar" | "en";
  summary: string[];
  flashcards: FlashcardItem[];
  mindMap: MindMapData;
  quiz: QuizQuestion[];
}

export interface StudyPackRecord extends StudyPackContent {
  id: string;
  createdAt: string;
  subject?: string;
  sourceType: SourceType;
  sourceLabel: string;
  outputLanguage: OutputLanguage;
  sourceWordCount: number;
  wasTruncated: boolean;
  masteredCardIds: string[];
  reviewCardIds: string[];
  lastQuizScore?: {
    correct: number;
    total: number;
  };
  syncedToCloud?: boolean;
}

export interface DailyUsageStatus {
  used: number;
  limit: number;
  remaining: number;
  isAuthenticated: boolean;
  usageDate: string;
  supabaseConfigured?: boolean;
}

export type ExtractionErrorCode =
  | "INVALID_YOUTUBE_URL"
  | "NO_TRANSCRIPT"
  | "YOUTUBE_BLOCKED"
  | "VIDEO_UNAVAILABLE"
  | "INVALID_FILE"
  | "INVALID_PDF"
  | "FILE_TOO_LARGE"
  | "EMPTY_FILE_TEXT"
  | "SCANNED_PDF"
  | "PASSWORD_PROTECTED_PDF"
  | "EXTRACTION_FAILED";

export interface YouTubeVideoMeta {
  videoId: string;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
}

export interface ExtractResponse {
  text: string;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
  videoId?: string;
  sourceLabel: string;
  wordCount: number;
  pageCount?: number;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  videoId?: string;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
  usage?: DailyUsageStatus;
}
