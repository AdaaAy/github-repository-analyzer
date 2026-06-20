import { NextRequest, NextResponse } from "next/server";
import { analyzeRepository } from "@/lib/analyzer";
import { AnalyzeRequest, AnalyzeErrorResponse } from "@/types";

export const maxDuration = 120; // Vercel: max 120 seconds for this route

export async function POST(request: NextRequest) {
  let body: AnalyzeRequest;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json<AnalyzeErrorResponse>(
      { success: false, error: "Geçersiz istek formatı." },
      { status: 400 }
    );
  }

  const { repoUrl, language } = body;

  if (!repoUrl || typeof repoUrl !== "string") {
    return NextResponse.json<AnalyzeErrorResponse>(
      { success: false, error: "repoUrl alanı zorunludur." },
      { status: 400 }
    );
  }

  if (language !== "tr" && language !== "en") {
    return NextResponse.json<AnalyzeErrorResponse>(
      { success: false, error: "language alanı 'tr' veya 'en' olmalıdır." },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeRepository(repoUrl, language);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[/api/analyze] Error:", error.message);

    return NextResponse.json<AnalyzeErrorResponse>(
      { success: false, error: error.message || "Analiz sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
