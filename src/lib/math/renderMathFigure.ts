import { MathFigureSpec } from "./types";
import { render2D } from "./render2D";
import { render3D } from "./render3D";

export function renderMathFigure(spec: MathFigureSpec): string {
  if (spec.kind === "geometry2d") {
    return render2D(spec);
  }

  if (spec.kind === "solid3d") {
    return render3D(spec);
  }

  throw new Error("Unsupported math figure kind");
}

export function wrapTikzDocument(tikz: string): string {
  return `
\\documentclass[tikz,border=5pt]{standalone}
\\usepackage{tikz}
\\usetikzlibrary{calc}
\\begin{document}
${tikz}
\\end{document}
`;
}
