import { Geometry2DFigureSpec } from "./types";

export function render2D(spec: Geometry2DFigureSpec): string {
  const lines: string[] = [];

  lines.push(`\\begin{tikzpicture}[scale=1]`);

  for (const [name, [x, y]] of Object.entries(spec.points)) {
    lines.push(`\\coordinate (${name}) at (${x}, ${y});`);
  }

  for (const [a, b] of spec.segments) {
    lines.push(`\\draw (${a}) -- (${b});`);
  }

  for (const label of spec.labels ?? Object.keys(spec.points)) {
    lines.push(`\\node[above] at (${label}) {${label}};`);
  }

  lines.push(`\\end{tikzpicture}`);

  return lines.join("\n");
}
