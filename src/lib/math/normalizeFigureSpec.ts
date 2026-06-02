import { buildFallbackFigureFromText } from "./buildFallbackFigureFromText";
import type {
  Geometry2DFigureSpec,
  MathFigureSpec,
  NormalizedFigureResult,
  Solid3DFigureSpec,
} from "./types";

function finite(n: unknown, fallback: number): number {
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}

function positiveFinite(n: unknown, fallback: number): number {
  const v = finite(n, fallback);
  return v > 0 ? v : fallback;
}

// normalizeFigureSpec
// ─────────────────────────────────────────────────────────────────────────
// Take a raw MathFigureSpec (e.g. parsed from GPT JSON) and return a
// cleaned-up, internally consistent figure the renderers can rely on.
//   - drops segments that reference unknown points
//   - fills in default sizes when the model omits them
//   - applies the figureType / solidType invariants (e.g. circle figureType
//     should have exactly one center point)
//   - if raw input is unusable, falls back to buildFallbackFigureFromText(problemText)
//   - records every adjustment in `warnings` so the API can surface them
// Returns { figure: null, warnings } when input is too broken AND the
// problem text yields no fallback either.

export function normalizeFigureSpec(input: unknown, problemText = ""): NormalizedFigureResult {
  const warnings: string[] = [];

  const kind = input && typeof input === "object" ? (input as { kind?: string }).kind : undefined;

  if (kind === "geometry2d") return normalize2D(input as Geometry2DFigureSpec, warnings);
  if (kind === "solid3d")    return normalize3D(input as Solid3DFigureSpec, warnings);

  // No usable input → try to derive one from the problem text.
  if (!input) {
    warnings.push("figureSpec 입력이 비어 있음 — 문제 본문에서 도형 추론 시도");
  } else {
    warnings.push(`알 수 없는 kind: ${kind ?? "(없음)"} — 문제 본문에서 도형 추론 시도`);
  }
  const fromText = buildFallbackFigureFromText(problemText);
  if (!fromText) {
    warnings.push("문제 본문에서도 도형을 찾을 수 없음");
    return { figure: null, warnings };
  }
  warnings.push(`본문 키워드로 ${fromText.kind === "solid3d" ? fromText.solidType : fromText.figureType} 보강`);
  if (fromText.kind === "geometry2d") return normalize2D(fromText, warnings);
  return normalize3D(fromText, warnings);
}

// ───────────────────────────── 2D ─────────────────────────────

function normalize2D(input: Geometry2DFigureSpec, warnings: string[]): NormalizedFigureResult {
  const figureType = input.figureType;
  if (figureType !== "triangle" && figureType !== "circle" && figureType !== "quadrilateral") {
    return { figure: null, warnings: [...warnings, `잘못된 figureType: ${figureType}`] };
  }

  const points: Record<string, [number, number]> = {};
  for (const [name, p] of Object.entries(input.points ?? {})) {
    if (!Array.isArray(p) || p.length !== 2) {
      warnings.push(`점 ${name}: 좌표 형식이 잘못되어 [0,0]으로 보정`);
      points[name] = [0, 0];
      continue;
    }
    const x = finite(p[0], NaN);
    const y = finite(p[1], NaN);
    if (Number.isNaN(x) || Number.isNaN(y)) {
      warnings.push(`점 ${name}: NaN/비유한 좌표를 [0,0]으로 보정`);
      points[name] = [0, 0];
    } else {
      points[name] = [x, y];
    }
  }

  const known = new Set(Object.keys(points));
  const segments: [string, string][] = [];
  for (const seg of input.segments ?? []) {
    if (!Array.isArray(seg) || seg.length !== 2) {
      warnings.push("segments 항목 형식이 잘못되어 제거됨");
      continue;
    }
    const [a, b] = seg;
    if (!known.has(a) || !known.has(b)) {
      warnings.push(`segment ${a}-${b}: 정의되지 않은 점`);
      continue;
    }
    if (a === b) {
      warnings.push(`segment ${a}-${a}: 자기 자신과의 선분은 무시`);
      continue;
    }
    segments.push([a, b]);
  }

  if (figureType === "triangle" && known.size < 3) {
    warnings.push("삼각형인데 점이 3개 미만이라 기본 삼각형을 보강");
    fillTriangle(points, known);
  }
  if (figureType === "quadrilateral" && known.size < 4) {
    warnings.push("사각형인데 점이 4개 미만이라 기본 사각형을 보강");
    fillQuadrilateral(points, known);
  }
  if (figureType === "circle" && known.size === 0) {
    warnings.push("원인데 중심점이 없어 기본 점 O 추가");
    points["O"] = [0, 0];
  }

  if (figureType === "triangle" || figureType === "quadrilateral") {
    closePolygonSegments(figureType === "triangle" ? 3 : 4, points, segments, warnings);
  }

  const figure: Geometry2DFigureSpec = {
    kind: "geometry2d",
    figureType,
    points,
    segments,
    labels: input.labels,
    measurements: (input.measurements ?? []).filter((m) => {
      if (m.type !== "length" && m.type !== "angle") {
        warnings.push(`measurement.type=${m.type}는 2D에서 지원하지 않음`);
        return false;
      }
      return true;
    }),
  };
  return { figure, warnings };
}

function fillTriangle(points: Record<string, [number, number]>, known: Set<string>) {
  const defaults: Array<[string, [number, number]]> = [
    ["A", [0, 0]],
    ["B", [6, 0]],
    ["C", [3, 5]],
  ];
  for (const [name, p] of defaults) {
    if (known.size >= 3) return;
    if (!known.has(name)) { points[name] = p; known.add(name); }
  }
}

function fillQuadrilateral(points: Record<string, [number, number]>, known: Set<string>) {
  const defaults: Array<[string, [number, number]]> = [
    ["A", [0, 0]],
    ["B", [6, 0]],
    ["C", [6, 4]],
    ["D", [0, 4]],
  ];
  for (const [name, p] of defaults) {
    if (known.size >= 4) return;
    if (!known.has(name)) { points[name] = p; known.add(name); }
  }
}

function closePolygonSegments(
  n: number,
  points: Record<string, [number, number]>,
  segments: [string, string][],
  warnings: string[],
) {
  const names = Object.keys(points).slice(0, n);
  if (names.length < n) return;
  const have = new Set(segments.map(([a, b]) => (a < b ? `${a}|${b}` : `${b}|${a}`)));
  for (let i = 0; i < n; i++) {
    const a = names[i], b = names[(i + 1) % n];
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!have.has(k)) {
      segments.push([a, b]);
      have.add(k);
      warnings.push(`다각형 변 ${a}-${b}를 자동으로 추가`);
    }
  }
}

// ───────────────────────────── 3D ─────────────────────────────

function normalize3D(input: Solid3DFigureSpec, warnings: string[]): NormalizedFigureResult {
  const solidType = input.solidType;
  const allowed = ["prism", "cube", "cuboid", "pyramid", "cylinder", "cone", "sphere"] as const;
  if (!allowed.includes(solidType)) {
    return { figure: null, warnings: [...warnings, `잘못된 solidType: ${solidType}`] };
  }

  const view: NonNullable<Solid3DFigureSpec["view"]> = {
    projection: input.view?.projection ?? "isometric",
    hiddenLineStyle: input.view?.hiddenLineStyle ?? "dashed",
  };

  let width  = positive(input.width);
  let depth  = positive(input.depth);
  let height = positive(input.height);
  let radius = positive(input.radius);
  let base   = input.base;

  switch (solidType) {
    case "cube": {
      const s = width ?? depth ?? height ?? base?.edge ?? 4;
      width = s; depth = s; height = s;
      if (input.width !== undefined && input.width !== s) warnings.push("cube의 변 길이를 통일");
      break;
    }
    case "cuboid": {
      if (width === undefined)  { width = 4;  warnings.push("cuboid.width 누락 → 4 사용"); }
      if (depth === undefined)  { depth = 3;  warnings.push("cuboid.depth 누락 → 3 사용"); }
      if (height === undefined) { height = 5; warnings.push("cuboid.height 누락 → 5 사용"); }
      break;
    }
    case "prism":
    case "pyramid": {
      base = base ?? { type: "regular", sides: 4, edge: 4 };
      if (base.type && base.type !== "regular") {
        warnings.push("base.type은 현재 'regular'만 지원");
      }
      base.type = "regular";
      if (!positive(base.sides) || (base.sides ?? 0) < 3) {
        warnings.push(`base.sides 누락/잘못 → 4 사용`);
        base.sides = 4;
      }
      if (!positive(base.edge)) {
        warnings.push("base.edge 누락 → 4 사용");
        base.edge = 4;
      }
      if (height === undefined) {
        warnings.push(`${solidType}.height 누락 → 5 사용`);
        height = 5;
      }
      break;
    }
    case "cylinder":
    case "cone": {
      if (radius === undefined) {
        warnings.push(`${solidType}.radius 누락 → 2 사용`);
        radius = 2;
      }
      if (height === undefined) {
        warnings.push(`${solidType}.height 누락 → 5 사용`);
        height = 5;
      }
      break;
    }
    case "sphere": {
      if (radius === undefined) {
        warnings.push("sphere.radius 누락 → 3 사용");
        radius = 3;
      }
      break;
    }
  }

  const figure: Solid3DFigureSpec = {
    kind: "solid3d",
    solidType,
    base,
    width,
    depth,
    height,
    radius,
    labels: input.labels,
    view,
  };
  return { figure, warnings };
}

function positive(v: unknown): number | undefined {
  return typeof v === "number" && isFinite(v) && v > 0 ? v : undefined;
}

export function isGeometry2D(fig: MathFigureSpec): fig is Geometry2DFigureSpec {
  return fig.kind === "geometry2d";
}

export function isSolid3D(fig: MathFigureSpec): fig is Solid3DFigureSpec {
  return fig.kind === "solid3d";
}
