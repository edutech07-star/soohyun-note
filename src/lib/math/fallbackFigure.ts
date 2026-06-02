import type { Geometry2DFigureSpec, MathFigureSpec, Solid3DFigureSpec } from "./types";

// Generic fallbacks when buildFallbackFigureFromText can't match any keyword
// and the model output is unparseable.

export function fallback2DTriangle(): Geometry2DFigureSpec {
  return {
    kind: "geometry2d",
    figureType: "triangle",
    points: { A: [0, 0], B: [6, 0], C: [3, 5] },
    segments: [["A", "B"], ["B", "C"], ["C", "A"]],
    labels: ["기본 삼각형"],
  };
}

export function fallback2DCircle(): Geometry2DFigureSpec {
  return {
    kind: "geometry2d",
    figureType: "circle",
    points: { O: [0, 0] },
    segments: [],
    measurements: [{ type: "length", target: "radius", value: 3, label: "r = 3" }],
    labels: ["기본 원"],
  };
}

export function fallback3DCube(): Solid3DFigureSpec {
  return {
    kind: "solid3d",
    solidType: "cube",
    width: 4,
    depth: 4,
    height: 4,
    view: { projection: "isometric", hiddenLineStyle: "dashed" },
    labels: ["기본 정육면체 (한 변 4)"],
  };
}

export function fallbackFor(raw: unknown): MathFigureSpec {
  if (raw && typeof raw === "object") {
    const kind = (raw as { kind?: string }).kind;
    if (kind === "solid3d") return fallback3DCube();
    if (kind === "geometry2d") {
      const ft = (raw as Geometry2DFigureSpec).figureType;
      if (ft === "circle") return fallback2DCircle();
    }
  }
  return fallback2DTriangle();
}
