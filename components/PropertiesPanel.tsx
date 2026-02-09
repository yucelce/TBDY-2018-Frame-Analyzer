import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';

export const PropertiesPanel: React.FC = () => {
  const { selectedNodeId, selectedElementId, nodes, elements, updateNodeLoad, updateElement, projectSettings } = useStore();
  
  const node = nodes.find(n => n.id === selectedNodeId);
  const element = elements.find(el => el.id === selectedElementId);

  // Node State
  const [fx, setFx] = useState(0);
  const [fy, setFy] = useState(0);

  // Element State
  const [b, setB] = useState(0);
  const [h, setH] = useState(0);
  const [w, setW] = useState(0);

  useEffect(() => {
    if (node) {
      setFx(node.loads.fx);
      setFy(node.loads.fy);
    }
  }, [node]);

  useEffect(() => {
    if (element) {
        setB(element.section.b);
        setH(element.section.h);
        setW(element.loads.w);
    }
  }, [element]);

  const handleApplyNode = () => {
    if (selectedNodeId) updateNodeLoad(selectedNodeId, Number(fx), Number(fy), 0);
  };

  const handleApplyElement = () => {
      if (selectedElementId) {
          updateElement(selectedElementId, {
              section: { b: Number(b), h: Number(h) },
              loads: { w: Number(w) }
          });
      }
  };

  const calculateWFromSettings = () => {
      const slabSelfWeight = (projectSettings.slabThickness / 1000) * 25; 
      const totalLoadPerArea = slabSelfWeight + projectSettings.slabDeadLoad + projectSettings.slabLiveLoad;
      const calculatedW = totalLoadPerArea * projectSettings.tributaryWidth;
      setW(Number(calculatedW.toFixed(3)));
  };

  if (!node && !element) {
      return (
          <div className="absolute top-4 right-4 w-64 bg-white/90 backdrop-blur p-4 rounded-xl shadow-lg border border-slate-200 z-10">
              <p className="text-slate-500 text-sm text-center italic">Düzenlemek için bir eleman veya düğüm seçin.</p>
          </div>
      )
  }

  // --- NODE VIEW ---
  if (node) {
    return (
        <div className="absolute top-4 right-4 w-64 bg-white p-4 rounded-xl shadow-lg border border-slate-200 z-10 flex flex-col gap-4">
        <h3 className="font-bold text-slate-800 border-b pb-2">Düğüm Özellikleri</h3>
        
        <div className="space-y-2">
            <div className="flex justify-between text-sm">
                <span className="text-slate-500">ID:</span>
                <span className="font-mono text-xs">{node.id.slice(0,8)}</span>
            </div>
            <div className="flex justify-between text-sm">
                <span className="text-slate-500">Konum:</span>
                <span>{Math.round(node.x)}, {Math.round(node.y)}</span>
            </div>
            <div className="flex justify-between text-sm">
                <span className="text-slate-500">Dx / Dy:</span>
                <span className="font-mono text-xs">{node.displacements.dx.toFixed(2)} / {node.displacements.dy.toFixed(2)}</span>
            </div>
        </div>

        <div className="border-t pt-2">
            <h4 className="font-semibold text-xs text-slate-500 mb-2 uppercase">Yükler (N)</h4>
            <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                    <label className="text-xs block mb-1">Fx</label>
                    <input type="number" value={fx} onChange={e => setFx(Number(e.target.value))} className="w-full border rounded p-1 text-sm"/>
                </div>
                <div>
                    <label className="text-xs block mb-1">Fy</label>
                    <input type="number" value={fy} onChange={e => setFy(Number(e.target.value))} className="w-full border rounded p-1 text-sm"/>
                </div>
            </div>
            <button onClick={handleApplyNode} className="w-full bg-slate-800 text-white py-1 rounded text-sm hover:bg-slate-700">Güncelle</button>
        </div>
        </div>
    );
  }

  // --- ELEMENT VIEW ---
  return (
    <div className="absolute top-4 right-4 w-64 bg-white p-4 rounded-xl shadow-lg border border-slate-200 z-10 flex flex-col gap-4">
        <h3 className="font-bold text-slate-800 border-b pb-2">Eleman Özellikleri</h3>
        <div className="text-xs text-slate-500 mb-1">{element?.type === 'COLUMN' ? 'KOLON' : 'KİRİŞ'} - ID: {element?.id.slice(0,6)}</div>

        <div>
            <h4 className="font-semibold text-xs text-slate-500 mb-2 uppercase">Kesit (mm)</h4>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="text-xs block mb-1">Genişlik (b)</label>
                    <input type="number" value={b} onChange={e => setB(Number(e.target.value))} className="w-full border rounded p-1 text-sm"/>
                </div>
                <div>
                    <label className="text-xs block mb-1">Yükseklik (h)</label>
                    <input type="number" value={h} onChange={e => setH(Number(e.target.value))} className="w-full border rounded p-1 text-sm"/>
                </div>
            </div>
        </div>

        <div className="border-t pt-2">
            <h4 className="font-semibold text-xs text-slate-500 mb-2 uppercase">Yayılı Yük (N/mm)</h4>
            <input type="number" value={w} onChange={e => setW(Number(e.target.value))} className="w-full border rounded p-1 text-sm mb-2"/>
            
            <button 
                onClick={calculateWFromSettings}
                className="w-full bg-blue-50 text-blue-600 border border-blue-200 py-1 rounded text-xs mb-2 hover:bg-blue-100"
            >
                Ayarlardan Hesapla (Döşeme)
            </button>
        </div>

        <button onClick={handleApplyElement} className="w-full bg-slate-800 text-white py-1 rounded text-sm hover:bg-slate-700">
            Güncelle
        </button>

        {element?.results && (
            <div className="border-t pt-2 text-xs bg-slate-50 p-2 rounded">
                <div><strong>N:</strong> {Math.round(element.results.N)} N</div>
                <div><strong>V:</strong> {Math.round(element.results.V)} N</div>
                <div><strong>M(i):</strong> {Math.round(element.results.M_start/1000)} kNm</div>
                <div><strong>M(j):</strong> {Math.round(element.results.M_end/1000)} kNm</div>
            </div>
        )}
    </div>
  );
};