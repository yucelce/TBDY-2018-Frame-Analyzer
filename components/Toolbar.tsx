import React from 'react';
import { useStore } from '../store/useStore';
import { ToolMode } from '../types';

export const Toolbar: React.FC = () => {
  const { toolMode, setToolMode, runAnalysis, clearAnalysis, reset } = useStore();

  const btnClass = (mode: ToolMode) => 
    `px-4 py-2 rounded text-sm font-medium transition-colors text-left ${
      toolMode === mode 
        ? 'bg-blue-600 text-white shadow-md' 
        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
    }`;

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Modelleme</div>
        <button onClick={() => setToolMode(ToolMode.SELECT)} className={btnClass(ToolMode.SELECT)}>
          Seç / Düzenle
        </button>
        <button onClick={() => setToolMode(ToolMode.NODE)} className={btnClass(ToolMode.NODE)}>
          Düğüm Ekle (Click)
        </button>
        <button onClick={() => setToolMode(ToolMode.BEAM)} className={btnClass(ToolMode.BEAM)}>
          Kiriş Ekle (2 Düğüm)
        </button>
        <button onClick={() => setToolMode(ToolMode.COLUMN)} className={btnClass(ToolMode.COLUMN)}>
          Kolon Ekle (2 Düğüm)
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Mesnet & Yük</div>
        <button onClick={() => setToolMode(ToolMode.SUPPORT_FIXED)} className={btnClass(ToolMode.SUPPORT_FIXED)}>
          Ankastre Mesnet
        </button>
        <button onClick={() => setToolMode(ToolMode.SUPPORT_PINNED)} className={btnClass(ToolMode.SUPPORT_PINNED)}>
          Sabit Mesnet
        </button>
        <button onClick={() => setToolMode(ToolMode.LOAD)} className={btnClass(ToolMode.LOAD)}>
          Yük Ekle (Seçili)
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Analiz</div>
        <button 
          onClick={runAnalysis} 
          className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700 shadow-md font-bold text-left"
        >
          HESAPLA (TBDY)
        </button>
        <button 
          onClick={clearAnalysis} 
          className="px-4 py-2 rounded text-slate-600 hover:bg-slate-100 text-xs border border-slate-200 text-left"
        >
          Sonuçları Temizle
        </button>
        <button 
          onClick={reset} 
          className="px-4 py-2 rounded text-red-600 hover:bg-red-50 text-xs border border-red-100 text-left"
        >
          Sıfırla
        </button>
      </div>
    </div>
  );
};