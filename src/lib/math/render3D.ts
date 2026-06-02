import { Solid3DFigureSpec } from "./types";

function finite(n: number, fallback: number): number {
  return Number.isFinite(n) ? n : fallback;
}

export function render3D(spec: Solid3DFigureSpec): string {
  if (spec.solidType === "prism") {
    return renderTriangularPrism(spec);
  }

  if (spec.solidType === "cube" || spec.solidType === "cuboid") {
    return renderCuboid(spec);
  }

  return renderCuboid({
    ...spec,
    solidType: "cuboid",
    width: 4,
    depth: 3,
    height: 4,
  });
}

function renderTriangularPrism(spec: Solid3DFigureSpec): string {
  const edge = finite(spec.base?.edge ?? 4, 4);
  const height = finite(spec.height ?? 6, 6);

  const h = Math.sqrt(3) * edge / 2;

  const A = [0, 0];
  const B = [edge, 0];
  const C = [edge / 2, h];

  const dx = 2.2;
  const dy = 1.5;

  const D = [A[0] + dx, A[1] + dy];
  const E = [B[0] + dx, B[1] + dy];
  const F = [C[0] + dx, C[1] + dy];

  return `
\\begin{tikzpicture}[scale=0.9]
  \\coordinate (A) at (${A[0]}, ${A[1]});
  \\coordinate (B) at (${B[0]}, ${B[1]});
  \\coordinate (C) at (${C[0]}, ${C[1]});
  \\coordinate (D) at (${D[0]}, ${D[1]});
  \\coordinate (E) at (${E[0]}, ${E[1]});
  \\coordinate (F) at (${F[0]}, ${F[1]});

  \\draw (A) -- (B) -- (C) -- cycle;
  \\draw (D) -- (E) -- (F) -- cycle;

  \\draw (A) -- (D);
  \\draw (B) -- (E);
  \\draw (C) -- (F);

  \\draw[dashed] (A) -- (D);

  \\node[left] at (A) {A};
  \\node[right] at (B) {B};
  \\node[above] at (C) {C};
  \\node[left] at (D) {D};
  \\node[right] at (E) {E};
  \\node[above] at (F) {F};

  \\node[below] at ($(A)!0.5!(B)$) {${edge}};
  \\node[right] at ($(B)!0.5!(E)$) {${height}};
\\end{tikzpicture}
`;
}

function renderCuboid(spec: Solid3DFigureSpec): string {
  const w = finite(spec.width ?? 4, 4);
  const d = finite(spec.depth ?? 3, 3);
  const h = finite(spec.height ?? 4, 4);

  return `
\\begin{tikzpicture}[scale=0.9]
  \\coordinate (A) at (0,0);
  \\coordinate (B) at (${w},0);
  \\coordinate (C) at (${w},${h});
  \\coordinate (D) at (0,${h});

  \\coordinate (E) at (${d * 0.6},${d * 0.45});
  \\coordinate (F) at (${w + d * 0.6},${d * 0.45});
  \\coordinate (G) at (${w + d * 0.6},${h + d * 0.45});
  \\coordinate (H) at (${d * 0.6},${h + d * 0.45});

  \\draw (A)--(B)--(C)--(D)--cycle;
  \\draw (E)--(F)--(G)--(H)--cycle;
  \\draw (B)--(F);
  \\draw (C)--(G);
  \\draw (D)--(H);
  \\draw[dashed] (A)--(E);

  \\node[left] at (A) {A};
  \\node[right] at (B) {B};
  \\node[right] at (C) {C};
  \\node[left] at (D) {D};

  \\node[below] at ($(A)!0.5!(B)$) {${w}};
  \\node[right] at ($(B)!0.5!(F)$) {${d}};
  \\node[right] at ($(B)!0.5!(C)$) {${h}};
\\end{tikzpicture}
`;
}
