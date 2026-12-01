import { extractText, getDocumentProxy, getMeta, inspectPages } from "unpdf";
import { ExtractorError } from "@/lib/extractors/youtube";
import { countWords, normalizeWhitespace } from "@/lib/text-utils";

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function extractPdfText(
  fileBuffer: ArrayBuffer,
  fileName: string
): Promise<{
  text: string;
  title: string;
  sourceLabel: string;
  wordCount: number;
  pageCount: number;
}> {
  if (fileBuffer.byteLength === 0) {
    throw new ExtractorError(
      "INVALID_PDF",
      "ملف PDF فارغ. يرجى رفع ملف صالح.",
      400
    );
  }

  if (fileBuffer.byteLength > MAX_PDF_BYTES) {
    throw new ExtractorError(
      "FILE_TOO_LARGE",
      "حجم ملف PDF يتجاوز الحد الأقصى المسموح به (10MB).",
      400
    );
  }

  const bytes = new Uint8Array(fileBuffer);
  // Verify %PDF header within the first 1024 bytes
  const headerSlice = Buffer.from(bytes.subarray(0, 1024)).toString("latin1");
  if (!headerSlice.includes("%PDF-")) {
    throw new ExtractorError(
      "INVALID_PDF",
      "الملف المرفوع ليس مستند PDF صالحاً.",
      400
    );
  }

  let pdfProxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

  try {
    pdfProxy = await getDocumentProxy(bytes);

    const [{ totalPages, text: rawExtracted }, metaResult] = await Promise.all([
      extractText(pdfProxy, { mergePages: true }),
      getMeta(pdfProxy).catch(() => null),
    ]);

    const cleanedText = normalizeWhitespace(rawExtracted || "");
    const meaningfulChars = cleanedText.replace(/\s+/g, "").length;

    if (meaningfulChars < 40) {
      let hasScannedImages = false;
      try {
        const inspected = await inspectPages(pdfProxy);
        hasScannedImages = inspected.pages.some(
          (p) => p.imageCount > 0 && p.textLength < 25
        );
      } catch {
        hasScannedImages = true;
      }

      if (hasScannedImages || totalPages > 0) {
        throw new ExtractorError(
          "SCANNED_PDF",
          "يبدو أن ملف PDF هذا عبارة عن صور ممسوحة ضوئياً ولا يحتوي على نص قابل للاستخراج. يرجى استخدام ملف PDF نصي أو استخراج النص ولصقه في التبويب الثالث.",
          422
        );
      }
    }

    const metaTitle = metaResult?.info?.Title?.trim();
    const fallbackTitle = fileName.replace(/\.pdf$/i, "").trim() || "PDF Document";

    return {
      text: cleanedText,
      title: metaTitle && metaTitle.length > 2 ? metaTitle : fallbackTitle,
      sourceLabel: fileName,
      wordCount: countWords(cleanedText),
      pageCount: totalPages,
    };
  } catch (err) {
    if (err instanceof ExtractorError) {
      throw err;
    }

    const message = err instanceof Error ? err.message : String(err);
    if (/password/i.test(message)) {
      throw new ExtractorError(
        "PASSWORD_PROTECTED_PDF",
        "ملف PDF محمي بكلمة مرور ولا يمكن قراءته. يرجى إزالة الحماية أو نسخ النص ولصقه في التبويب الثالث.",
        422
      );
    }

    throw new ExtractorError(
      "EXTRACTION_FAILED",
      "تعذّر استخراج النص من ملف PDF. تأكد من أن الملف غير تالف ويحتوي على نص قابل للقراءة.",
      422
    );
  } finally {
    if (pdfProxy && typeof pdfProxy.cleanup === "function") {
      await pdfProxy.cleanup().catch(() => undefined);
    }
  }
}
