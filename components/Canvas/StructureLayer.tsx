import React from 'react';
import { Layer, Circle, Line, Text, Group, RegularPolygon, Rect } from 'react-konva';
import { Node, Element, ToolMode } from '../../types';

interface StructureLayerProps {
  nodes: Node[];
  elements: Element[];
  selectedNodeId: string | null;
  selectedElementId: string | null;
  height: number; 
  onNodeClick: (id: string) => void;
  onElementClick: (id: string) => void;
}

const toCanvas = (y: number, h: number) => h - y;

export const StructureLayer: React.FC<StructureLayerProps> = ({ 
  nodes, elements, selectedNodeId, selectedElementId, height, onNodeClick, onElementClick 
}) => {
  
  return (
    <Layer>
      {/* ELEMENTS */}
      {elements.map((el) => {
        const n1 = nodes.find(n => n.id === el.nodeStartId);
        const n2 = nodes.find(n => n.id === el.nodeEndId);
        if (!n1 || !n2) return null;

        const x1 = n1.x;
        const y1 = toCanvas(n1.y, height);
        const x2 = n2.x;
        const y2 = toCanvas(n2.y, height);

        const isSelected = selectedElementId === el.id;

        let strokeColor = '#64748b'; 
        let strokeWidth = isSelected ? 6 : 4;
        
        if (el.designCheck) {
            strokeColor = el.designCheck.isShearSafe ? '#22c55e' : '#ef4444';
        }

        return (
          <Group key={el.id} onClick={() => onElementClick(el.id)} onTap={() => onElementClick(el.id)}>
             {/* Hit Area (Invisible thicker line for easier clicking) */}
             <Line points={[x1, y1, x2, y2]} stroke="transparent" strokeWidth={15} />
             
             {/* Visible Line */}
             <Line
                points={[x1, y1, x2, y2]}
                stroke={isSelected ? '#3b82f6' : strokeColor}
                strokeWidth={strokeWidth}
                lineCap="round"
                lineJoin="round"
             />
             
             {/* Kesit Bilgisi */}
             <Text 
                x={(x1+x2)/2 - 10} 
                y={(y1+y2)/2 - 20} 
                text={`${el.section.b}x${el.section.h}`}
                fontSize={9}
                fill="#94a3b8"
             />

             {/* Yük Bilgisi (Varsa) */}
             {el.loads.w > 0 && (
                 <Text 
                    x={(x1+x2)/2 - 10} 
                    y={(y1+y2)/2 - 10} 
                    text={`w=${el.loads.w.toFixed(1)}`}
                    fontSize={9}
                    fill="#ef4444"
                 />
             )}

             {/* Sonuçlar */}
             {el.results && (
                 <Text 
                    x={(x1+x2)/2} 
                    y={(y1+y2)/2} 
                    text={`M: ${Math.round(el.results.M_start/1000)}`}
                    fontSize={10}
                    fill="#334155"
                 />
             )}
          </Group>
        );
      })}

      {/* NODES */}
      {nodes.map((node) => {
        const cy = toCanvas(node.y, height);
        const isSelected = selectedNodeId === node.id;
        
        const isFixed = node.isFixed[0] && node.isFixed[1] && node.isFixed[2];
        const isPinned = node.isFixed[0] && node.isFixed[1] && !node.isFixed[2];

        return (
          <Group key={node.id} x={node.x} y={cy}>
            {isFixed && <Rect width={14} height={14} x={-7} y={4} fill="#0f172a" />}
            {isPinned && <RegularPolygon sides={3} radius={10} y={5} fill="#0f172a" />}
            
            <Circle
              radius={isSelected ? 8 : 5}
              fill={isSelected ? '#3b82f6' : '#cbd5e1'}
              stroke="#475569"
              strokeWidth={2}
              onClick={() => onNodeClick(node.id)}
              onTap={() => onNodeClick(node.id)}
              hitStrokeWidth={10}
            />
            
            {node.loads.fx !== 0 && (
                 <Group>
                    <Line points={[0,0, 20, 0]} stroke="red" strokeWidth={2} />
                    <RegularPolygon x={20} y={0} sides={3} radius={4} fill="red" rotation={90} />
                 </Group>
            )}
            {node.loads.fy !== 0 && (
                 <Group rotation={node.loads.fy < 0 ? 0 : 180}> 
                    <Line points={[0,-10, 0, -30]} stroke="red" strokeWidth={2} />
                    <RegularPolygon x={0} y={-10} sides={3} radius={4} fill="red" rotation={180} />
                 </Group>
            )}
            
            <Text 
                text={`${Math.round(node.x)},${Math.round(node.y)}`} 
                x={10} 
                y={-10} 
                fontSize={10} 
                fill="#94a3b8" 
                visible={isSelected}
            />
          </Group>
        );
      })}
    </Layer>
  );
};