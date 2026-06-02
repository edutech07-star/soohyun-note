import { NextResponse } from "next/server";
import { normalizeFigureSpec } from "@/lib/math/normalizeFigureSpec";
import { validateFigureSpec } from "@/lib/math/validateFigure";
import { renderMathFigure, wrapTikzDocument } from "@/lib/math/renderMathFigure";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const subject = body.subject ?? "math";
    const problemText = body.problemText ?? "";
    const rawFigureSpec = body.figureSpec ?? null;

    console.log("[generate] subject =", subject);
    console.log("[generate] problemText length =", problemText.length);
    console.log("[figure] raw exists =", !!rawFigureSpec);

    const normalized = normalizeFigureSpec(rawFigureSpec, problemText);

    console.log("[figure] normalize warnings =", normalized.warnings);

    const validation = validateFigureSpec(normalized.figure);

    console.log("[figure] validation =", validation);

    let tikz: string | null = null;
    let latex: string | null = null;

    if (normalized.figure && validation.ok) {
      tikz = renderMathFigure(normalized.figure);
      latex = wrapTikzDocument(tikz);
    } else {
      console.warn("[figure] skipped rendering due to validation errors");
    }

    return NextResponse.json({
      ok: true,
      problem: problemText,
      figureSpec: normalized.figure,
      figureWarnings: [
        ...normalized.warnings,
        ...validation.warnings,
      ],
      figureErrors: validation.errors,
      tikz,
      latex,
    });
  } catch (err) {
    console.error("[generate] failed", err);

    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
