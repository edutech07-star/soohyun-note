// math problem generator — figure spec
//
// MathFigureSpec = Geometry2DFigureSpec | Solid3DFigureSpec
// 둘 다 TikZ 문자열로 렌더링.

export type MathFigureSpec = Geometry2DFigureSpec | Solid3DFigureSpec;

export type Geometry2DFigureSpec = {
  kind: "geometry2d";
  figureType: "triangle" | "circle" | "quadrilateral";
  points: Record<string, [number, number]>;
  segments: [string, string][];
  labels?: string[];
  measurements?: {
    type: "length" | "angle";
    target: string;
    label?: string;
    value?: number;
  }[];
};

export type Solid3DFigureSpec = {
  kind: "solid3d";
  solidType:
    | "prism"
    | "cube"
    | "cuboid"
    | "pyramid"
    | "cylinder"
    | "cone"
    | "sphere";
  base?: {
    type?: "regular";
    sides?: number;
    edge?: number;
  };
  width?: number;
  depth?: number;
  height?: number;
  radius?: number;
  labels?: string[];
  view?: {
    projection: "isometric" | "oblique";
    hiddenLineStyle: "dashed" | "none";
  };
};

export type NormalizedFigureResult = {
  figure: MathFigureSpec | null;
  warnings: string[];
};

export interface ValidationIssue {
  severity: "error" | "warn";
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
}
