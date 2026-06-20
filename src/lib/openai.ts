import OpenAI from "openai";
import { buildSystemPrompt, buildAnalysisPrompt } from "./prompts";
import { FileContent, RepoInfo } from "@/types";

// ─── OpenAI Client ────────────────────────────────────────────────────────────

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY environment variable is not set. Please add it to your .env.local file."
    );
  }

  const baseURL =
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1";

  return new OpenAI({ apiKey, baseURL });
}

// ─── Rate-Limit Detector ──────────────────────────────────────────────────────

function isRateLimitError(err: unknown): boolean {
  const e = err as { status?: number; code?: string; message?: string };
  return (
    e.status === 429 ||
    e.code === "rate_limit_exceeded" ||
    (typeof e.message === "string" && e.message.toLowerCase().includes("rate limit"))
  );
}

// ─── Retry with Exponential Backoff ──────────────────────────────────────────

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 8_000; // 8 saniye taban gecikme

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (!isRateLimitError(err)) {
        // Rate limit dışı hata → retry yapma, direkt fırlat
        throw err;
      }

      if (attempt < retries) {
        // Exponential backoff: 8s, 16s, 32s
        const delay = BASE_DELAY_MS * Math.pow(2, attempt);
        console.warn(
          `[OpenAI] Rate limit hatası. ${attempt + 1}. deneme sonrası ${delay / 1000}s bekleniyor...`
        );
        await sleep(delay);
      }
    }
  }

  // Tüm retry'lar tükendi — kullanıcıya anlamlı mesaj
  throw new Error(
    "OpenAI rate limit aşıldı. Birkaç dakika sonra tekrar deneyin veya daha küçük bir repo seçin."
  );
}

// ─── Main Analysis Function ───────────────────────────────────────────────────

export async function generateAnalysis(
  repo: RepoInfo,
  fileTree: string,
  selectedFiles: string[],
  fileContents: FileContent[],
  language: "tr" | "en"
): Promise<string> {
  const client = getOpenAIClient();

  // Varsayılan model gpt-4o-mini (madde 8)
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const systemPrompt = buildSystemPrompt(language);
  const userPrompt = buildAnalysisPrompt(
    repo,
    fileTree,
    selectedFiles,
    fileContents,
    language
  );

  return withRetry(async () => {
    try {
      const response = await client.chat.completions.create({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 8000,
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error("OpenAI API boş bir yanıt döndürdü.");
      }

      return content;
    } catch (err: unknown) {
      const error = err as { status?: number; message?: string; code?: string };

      if (error.status === 401) {
        throw new Error(
          "OpenAI API anahtarı geçersiz. Lütfen .env.local dosyanızdaki OPENAI_API_KEY değerini kontrol edin."
        );
      }

      if (isRateLimitError(err)) {
        // withRetry bu hatayı yakalayarak retry yapacak
        throw err;
      }

      if (error.status === 503 || error.code === "ECONNREFUSED") {
        throw new Error(
          "OpenAI API şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin."
        );
      }

      if (error.message?.includes("context_length_exceeded")) {
        throw new Error(
          "Repo içeriği çok büyük, analiz için gönderilen içerik limit aşıyor. Daha küçük bir repo seçin."
        );
      }

      throw new Error(`OpenAI API hatası: ${error.message || "Bilinmeyen hata"}`);
    }
  });
}
