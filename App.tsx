import React, { useRef, useState } from 'react';
import { Stage } from 'react-konva';
import { useStore } from './store/useStore';
import { Grid } from './components/Canvas/Grid';
import { StructureLayer } from './components/Canvas/StructureLayer';
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { ToolMode } from './types';

const GRID_SIZE = 40; 
const CANVAS_HEIGHT = 800;
const CANVAS_WIDTH = 1200;

function App() {
  const stageRef = useRef<any>(null);
  const { 
    nodes, elements, toolMode, selectedNodeId, selectedElementId,
    addNode, addElement, toggleNodeSupport, selectObject 
  } = useStore();

  const [tempNodeId, setTempNodeId] = useState<string | null>(null);

  const handleStageClick = (e: any) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    if (!pos) return;

    const snappedX = Math.round(pos.x / GRID_SIZE) * GRID_SIZE;
    const snappedY = Math.round(pos.y / GRID_SIZE) * GRID_SIZE;
    const structY = CANVAS_HEIGHT - snappedY;

    if (toolMode === ToolMode.NODE) {
      const clickedOnShape = e.target.className === 'Circle' || e.target.className === 'Line';
      if (!clickedOnShape) {
          addNode(snappedX, structY);
      }
    } else if (toolMode === ToolMode.SELECT) {
        const clickedOnEmpty = e.target === stage;
        if(clickedOnEmpty) selectObject(null, null);
    }
  };

  const handleNodeClick = (id: string) => {
    if (toolMode === ToolMode.SELECT) {
        selectObject('NODE', id);
    } 
    else if (toolMode === ToolMode.BEAM || toolMode === ToolMode.COLUMN) {
        if (tempNodeId === null) {
            setTempNodeId(id); 
        } else {
            if (tempNodeId !== id) {
                addElement(tempNodeId, id, toolMode);
            }
            setTempNodeId(null); 
        }
    }
    else if (toolMode === ToolMode.SUPPORT_FIXED) {
        toggleNodeSupport(id, 'FIXED');
    }
    else if (toolMode === ToolMode.SUPPORT_PINNED) {
        toggleNodeSupport(id, 'PINNED');
    }
  };

  const handleElementClick = (id: string) => {
      if (toolMode === ToolMode.SELECT) {
          selectObject('ELEMENT', id);
      }
  };

  return (
    <div className="flex w-screen h-screen bg-slate-50 overflow-hidden">
      {/* LEFT SIDEBAR - Tools & Settings */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col gap-4 p-4 overflow-y-auto shrink-0 z-20 shadow-lg">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">TBDY 2018 Analyzer</h1>
        <Toolbar />
        <SettingsPanel />
      </aside>

      {/* MAIN CANVAS AREA */}
      <main className="flex-1 relative bg-slate-100 overflow-hidden">
        <PropertiesPanel />
        
        <div className="absolute inset-0">
            <Stage 
                width={CANVAS_WIDTH} 
                height={CANVAS_HEIGHT} 
                onClick={handleStageClick}
                ref={stageRef}
                style={{ cursor: toolMode === ToolMode.SELECT ? 'default' : 'crosshair' }}
            >
                <Grid width={CANVAS_WIDTH} height={CANVAS_HEIGHT} gap={GRID_SIZE} />
                <StructureLayer 
                    nodes={nodes} 
                    elements={elements} 
                    selectedNodeId={selectedNodeId || tempNodeId}
                    selectedElementId={selectedElementId}
                    height={CANVAS_HEIGHT}
                    onNodeClick={handleNodeClick}
                    onElementClick={handleElementClick}
                />
            </Stage>
        </div>

        {/* Info Footer */}
        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur p-2 rounded-lg shadow border border-slate-200 text-xs text-slate-500 pointer-events-none">
            <div className="font-semibold text-slate-700">Durum Paneli</div>
            {nodes.length} Düğüm | {elements.length} Eleman | Mod: <span className="font-mono text-blue-600">{toolMode}</span>
            <br/>
            Yeşil: Güvenli, Kırmızı: Yetersiz, Gri: Bekliyor
        </div>
      </main>
    </div>
  );
}

export default App;