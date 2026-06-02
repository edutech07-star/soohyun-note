import type {
  Geometry2DFigureSpec,
  MathFigureSpec,
  Solid3DFigureSpec,
} from "./types";

// validateFigureSpec
// ──────────────────────────────────────────────────────────────────────
// Verify a *normalized* figure is renderable. Returns the shape the API
// route expects: { ok, warnings, errors }.
//
//   - never throws — even on completely broken input, returns ok=false
//   - distinguishes errors (block rendering) from warnings (just FYI)
//   - tolerates null/undefined → ok=false with explanatory error

export interface SpecValidationResult {
  ok: boolean;
  warnings: string[];
  errors: string[];
}

export function validateFigureSpec(figure: MathFigureSpec | null | undefined): SpecValidationResult {
  if (!figure) {
    return { ok: false, warnings: [], errors: ["figureSpec이 null입니다."] };
  }
  if (figure.kind === "geometry2d") return validate2D(figure);
  if (figure.kind === "solid3d")    return validate3D(figure);
  return {
    ok: false,
    warnings: [],
    errors: [`알 수 없는 figure kind: ${(figure as { kind?: unknown }).kind}`],
  };
}

// keep the old export name working for any callers that still use it
export const validateFigure = validateFigureSpec;

// ───────────────────────────── 2D ─────────────────────────────

function validate2D(fig: Geometry2DFigureSpec): SpecValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const names = Object.keys(fig.points ?? {});

  if (names.length === 0) {
    errors.push("2D 도형에 점이 하나도 없어요.");
  }

  for (const name of names) {
    const p = fig.points[name];
    if (!Array.isArray(p) || p.length !== 2) {
      errors.push(`점 ${name}: 좌표가 [x, y] 형식이 아니에요.`);
      continue;
    }
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      errors.push(`점 ${name}: 좌표가 NaN/Infinity예요.`);
    }
  }

  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = fig.points[names[i]];
      const b = fig.points[names[j]];
      if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) {
        warnings.push(`점 ${names[i]}와 ${names[j]}가 거의 같은 위치예요.`);
      }
    }
  }

  for (const [a, b] of fig.segments ?? []) {
    if (!fig.points[a] || !fig.points[b]) {
      errors.push(`선분 ${a}${b}: 정의되지 않은 점`);
    }
  }

  if (fig.figureType === "triangle" && names.length < 3) {
    errors.push("삼각형에는 점이 최소 3개 필요해요.");
  }
  if (fig.figureType === "quadrilateral" && names.length < 4) {
    errors.push("사각형에는 점이 최소 4개 필요해요.");
  }

  return { ok: errors.length === 0, warnings, errors };
}

// ───────────────────────────── 3D ─────────────────────────────

function validate3D(fig: Solid3DFigureSpec): SpecValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  const requirePositive = (name: "width" | "depth" | "height" | "radius") => {
    const v = fig[name];
    if (v === undefined) {
      errors.push(`${fig.solidType}.${name} 값이 없어요.`);
    } else if (!Number.isFinite(v)) {
      errors.push(`${fig.solidType}.${name} = ${v} (유한수가 아니에요).`);
    } else if (v <= 0) {
      errors.push(`${fig.solidType}.${name} = ${v} 는 입체에 사용할 수 없어요.`);
    }
  };

  switch (fig.solidType) {
    case "cube":
      requirePositive("width");
      break;
    case "cuboid":
      requirePositive("width");
      requirePositive("depth");
      requirePositive("height");
      break;
    case "prism":
    case "pyramid":
      requirePositive("height");
      if (!fig.base || !fig.base.sides || fig.base.sides < 3) {
        errors.push(`${fig.solidType}.base.sides ≥ 3 이 필요해요.`);
      }
      if (!fig.base?.edge || !Number.isFinite(fig.base.edge) || fig.base.edge <= 0) {
        errors.push(`${fig.solidType}.base.edge > 0 이 필요해요.`);
      }
      break;
    case "cylinder":
    case "cone":
      requirePositive("radius");
      requirePositive("height");
      break;
    case "sphere":
      requirePositive("radius");
      break;
  }

  if (fig.view && fig.view.projection !== "isometric" && fig.view.projection !== "oblique") {
    errors.push("view.projection 은 isometric 또는 oblique 만 지원해요.");
  }

  return { ok: errors.length === 0, warnings, errors };
}
