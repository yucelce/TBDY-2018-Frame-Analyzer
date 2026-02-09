import React from 'react';
import { Layer, Line } from 'react-konva';

interface GridProps {
  width: number;
  height: number;
  gap: number;
}

export const Grid: React.FC<GridProps> = ({ width, height, gap }) => {
  const lines = [];

  // Vertical Lines
  for (let i = 0; i < width / gap; i++) {
    lines.push(
      <Line
        key={`v-${i}`}
        points={[i * gap, 0, i * gap, height]}
        stroke="#e2e8f0"
        strokeWidth={1}
      />
    );
  }

  // Horizontal Lines
  for (let i = 0; i < height / gap; i++) {
    lines.push(
      <Line
        key={`h-${i}`}
        points={[0, i * gap, width, i * gap]}
        stroke="#e2e8f0"
        strokeWidth={1}
      />
    );
  }

  return <Layer listening={false}>{lines}</Layer>;
};