import type {
  ExtractionErrorCode,
  OutputLanguage,
  YouTubeVideoMeta,
} from "@/types/mindsnap";
import { countWords, normalizeWhitespace } from "@/lib/text-utils";

export class ExtractorError extends Error {
  code: ExtractionErrorCode;
  status: number;
  videoMeta?: YouTubeVideoMeta;

  constructor(
    code: ExtractionErrorCode,
    message: string,
    status = 422,
    videoMeta?: YouTubeVideoMeta
  ) {
    super(message);
    this.name = "ExtractorError";
    this.code = code;
    this.status = status;
    this.videoMeta = videoMeta;
  }
}

interface CaptionTrack {
  baseUrl: string;
  languageCode: string;
  kind?: string;
  name?: { simpleText?: string; runs?: Array<{ text?: string }> };
}

interface PlayerResponse {
  playabilityStatus?: {
    status?: string;
    reason?: string;
  };
  videoDetails?: {
    videoId?: string;
    title?: string;
    author?: string;
    lengthSeconds?: string;
  };
  captions?: {
    playerCaptionsTracklistRenderer?: {
      captionTracks?: CaptionTrack[];
    };
  };
}

const INNERTUBE_PLAYER_URL =
  "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

const ANDROID_UA =
  "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip";
const IOS_UA =
  "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_2 like Mac OS X; en_US)";
const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const WEB_CONSENT_COOKIE = "CONSENT=YES+cb.20210328-17-p0.en+FX+999";

export function parseYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const vParam = parsed.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      return vParam;
    }

    const parts = parsed.pathname.split("/").filter(Boolean);
    if (
      parts.length >= 2 &&
      ["shorts", "embed", "live", "v"].includes(parts[0]) &&
      /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
    ) {
      return parts[1];
    }
  }

  return null;
}

function extractBalancedJson(source: string, marker: string): string | null {
  const markerIndex = source.indexOf(marker);
  if (markerIndex === -1) return null;

  const startBrace = source.indexOf("{", markerIndex + marker.length);
  if (startBrace === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startBrace; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return source.slice(startBrace, i + 1);
      }
    }
  }
  return null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCodePoint(Number.parseInt(dec, 10))
    )
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    );
}

function parseCaptionXml(xml: string): string {
  const segments: string[] = [];

  const textTagRegex = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let match: RegExpExecArray | null;
  while ((match = textTagRegex.exec(xml)) !== null) {
    const cleaned = decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned) segments.push(cleaned);
  }

  if (segments.length > 0) {
    return normalizeWhitespace(segments.join(" "));
  }

  const pTagRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  while ((match = pTagRegex.exec(xml)) !== null) {
    const cleaned = decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned) segments.push(cleaned);
  }

  return normalizeWhitespace(segments.join(" "));
}

function parseCaptionJson3(payload: string): string {
  try {
    const parsed = JSON.parse(payload) as {
      events?: Array<{ segs?: Array<{ utf8?: string }> }>;
    };
    if (!Array.isArray(parsed.events)) return "";
    const parts: string[] = [];
    for (const ev of parsed.events) {
      if (!Array.isArray(ev.segs)) continue;
      const line = ev.segs
        .map((s) => s.utf8 ?? "")
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      if (line && line !== "\n") {
        parts.push(line);
      }
    }
    return normalizeWhitespace(parts.join(" "));
  } catch {
    return "";
  }
}

function pickBestTrack(
  tracks: CaptionTrack[],
  preferredLanguage: OutputLanguage
): CaptionTrack {
  const isManual = (t: CaptionTrack) => t.kind !== "asr";

  const findManualByLang = (lang: string) =>
    tracks.find(
      (t) => t.languageCode.toLowerCase().startsWith(lang) && isManual(t)
    );
  const findAnyByLang = (lang: string) =>
    tracks.find((t) => t.languageCode.toLowerCase().startsWith(lang));

  if (preferredLanguage === "ar" || preferredLanguage === "en") {
    return (
      findManualByLang(preferredLanguage) ||
      findAnyByLang(preferredLanguage) ||
      tracks.find(isManual) ||
      tracks[0]
    );
  }

  return (
    findManualByLang("ar") ||
    findManualByLang("en") ||
    tracks.find(isManual) ||
    findAnyByLang("ar") ||
    findAnyByLang("en") ||
    tracks[0]
  );
}

async function fetchInnerTubeClient(
  videoId: string,
  clientConfig: Record<string, unknown>,
  userAgent: string
): Promise<PlayerResponse | null> {
  try {
    const res = await fetch(INNERTUBE_PLAYER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": userAgent,
        Origin: "https://www.youtube.com",
      },
      body: JSON.stringify({
        videoId,
        context: {
          client: clientConfig,
        },
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;
    return (await res.json()) as PlayerResponse;
  } catch {
    return null;
  }
}

async function fetchWebWatchPlayer(
  videoId: string
): Promise<PlayerResponse | null> {
  try {
    const watchRes = await fetch(
      `https://www.youtube.com/watch?v=${videoId}&hl=en`,
      {
        headers: {
          "User-Agent": DESKTOP_UA,
          "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
          Cookie: WEB_CONSENT_COOKIE,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!watchRes.ok) return null;
    const html = await watchRes.text();
    const playerJson = extractBalancedJson(html, "ytInitialPlayerResponse =");
    if (!playerJson) return null;
    return JSON.parse(playerJson) as PlayerResponse;
  } catch {
    return null;
  }
}

export async function fetchYouTubeOembedMeta(
  videoId: string
): Promise<YouTubeVideoMeta> {
  const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) {
      return { videoId, thumbnailUrl: fallbackThumb };
    }
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      videoId,
      title: data.title?.trim() || undefined,
      authorName: data.author_name?.trim() || undefined,
      thumbnailUrl: data.thumbnail_url?.trim() || fallbackThumb,
    };
  } catch {
    return { videoId, thumbnailUrl: fallbackThumb };
  }
}

async function fetchTrackText(
  track: CaptionTrack,
  userAgent: string
): Promise<string> {
  const baseUrl = track.baseUrl;
  const json3Url = baseUrl.includes("fmt=")
    ? baseUrl.replace(/fmt=[^&]+/, "fmt=json3")
    : `${baseUrl}&fmt=json3`;

  try {
    const jsonRes = await fetch(json3Url, {
      headers: { "User-Agent": userAgent },
      signal: AbortSignal.timeout(10000),
    });
    if (jsonRes.ok) {
      const body = await jsonRes.text();
      if (body.trim().startsWith("{")) {
        const parsed = parseCaptionJson3(body);
        if (parsed.length > 0) return parsed;
      }
    }
  } catch {
    // Fallback to XML
  }

  try {
    const xmlRes = await fetch(baseUrl, {
      headers: { "User-Agent": userAgent },
      signal: AbortSignal.timeout(10000),
    });
    if (!xmlRes.ok) return "";
    const xmlText = await xmlRes.text();
    return parseCaptionXml(xmlText);
  } catch {
    return "";
  }
}

export async function extractYoutubeTranscript(
  youtubeUrl: string,
  preferredLanguage: OutputLanguage = "auto"
): Promise<{
  text: string;
  title: string;
  authorName?: string;
  thumbnailUrl?: string;
  sourceLabel: string;
  wordCount: number;
  videoId: string;
}> {
  const videoId = parseYouTubeVideoId(youtubeUrl);
  if (!videoId) {
    throw new ExtractorError(
      "INVALID_YOUTUBE_URL",
      "رابط YouTube غير صالح. تأكد من لصق رابط فيديو صحيح مثل youtube.com/watch?v=... أو youtu.be/...",
      400
    );
  }

  const oembedPromise = fetchYouTubeOembedMeta(videoId);

  const attempts: Array<{
    name: string;
    userAgent: string;
    run: () => Promise<PlayerResponse | null>;
  }> = [
    {
      name: "ANDROID",
      userAgent: ANDROID_UA,
      run: () =>
        fetchInnerTubeClient(
          videoId,
          {
            clientName: "ANDROID",
            clientVersion: "20.10.38",
            androidSdkVersion: 30,
            hl: "en",
            gl: "US",
          },
          ANDROID_UA
        ),
    },
    {
      name: "IOS",
      userAgent: IOS_UA,
      run: () =>
        fetchInnerTubeClient(
          videoId,
          {
            clientName: "IOS",
            clientVersion: "20.10.4",
            deviceMake: "Apple",
            deviceModel: "iPhone16,2",
            hl: "en",
            gl: "US",
          },
          IOS_UA
        ),
    },
    {
      name: "WEB",
      userAgent: DESKTOP_UA,
      run: () => fetchWebWatchPlayer(videoId),
    },
  ];

  let selectedPlayer: PlayerResponse | null = null;
  let selectedTracks: CaptionTrack[] = [];
  let selectedUserAgent = ANDROID_UA;
  const playabilityStatuses: string[] = [];

  for (const attempt of attempts) {
    const player = await attempt.run();
    if (!player) continue;

    const status = player.playabilityStatus?.status;
    if (status) {
      playabilityStatuses.push(status);
    }

    const tracks =
      player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];

    if (tracks.length > 0) {
      selectedPlayer = player;
      selectedTracks = tracks;
      selectedUserAgent = attempt.userAgent;
      break;
    }

    if (!selectedPlayer) {
      selectedPlayer = player;
    }
  }

  const oembedMeta = await oembedPromise;
  const enrichedMeta: YouTubeVideoMeta = {
    videoId,
    title:
      selectedPlayer?.videoDetails?.title?.trim() || oembedMeta.title,
    authorName:
      selectedPlayer?.videoDetails?.author?.trim() || oembedMeta.authorName,
    thumbnailUrl: oembedMeta.thumbnailUrl,
  };

  if (selectedTracks.length === 0) {
    const hadOkPlayability = playabilityStatuses.some((s) => s === "OK");
    const blockedByLoginRequired =
      playabilityStatuses.length > 0 &&
      playabilityStatuses.every((s) => s === "LOGIN_REQUIRED");

    if (!hadOkPlayability && blockedByLoginRequired) {
      throw new ExtractorError(
        "YOUTUBE_BLOCKED",
        "قيّد YouTube الجلب التلقائي من هذا السيرفر (LOGIN_REQUIRED). يمكنك نسخ تفريغ الفيديو من زر \"إظهار النص (Show transcript)\" ولصقه أدناه.",
        422,
        enrichedMeta
      );
    }

    throw new ExtractorError(
      "NO_TRANSCRIPT",
      "لم يتم العثور على ترجمة أو نص تلقائي لهذا الفيديو. يمكنك لصق تفريغ الفيديو أدناه للمتابعة.",
      422,
      enrichedMeta
    );
  }

  const chosenTrack = pickBestTrack(selectedTracks, preferredLanguage);
  const transcriptText = await fetchTrackText(chosenTrack, selectedUserAgent);

  if (!transcriptText || transcriptText.replace(/\s+/g, "").length < 30) {
    throw new ExtractorError(
      "NO_TRANSCRIPT",
      "تعذّر استخراج نص كافٍ من ترجمة هذا الفيديو. يمكنك لصق تفريغ الفيديو أدناه للمتابعة.",
      422,
      enrichedMeta
    );
  }

  return {
    text: transcriptText,
    title: enrichedMeta.title || `YouTube (${videoId})`,
    authorName: enrichedMeta.authorName,
    thumbnailUrl: enrichedMeta.thumbnailUrl,
    sourceLabel: `https://www.youtube.com/watch?v=${videoId}`,
    wordCount: countWords(transcriptText),
    videoId,
  };
}
