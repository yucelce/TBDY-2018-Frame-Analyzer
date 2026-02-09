import React from 'react';
import { useStore } from '../store/useStore';

export const SettingsPanel: React.FC = () => {
  const { projectSettings, updateSettings } = useStore();

  const handleChange = (key: string, value: number) => {
      updateSettings({ [key]: value });
  };

  const handleDimChange = (type: 'defaultColumn' | 'defaultBeam', dim: 'b' | 'h', value: number) => {
      updateSettings({
          [type]: {
              ...projectSettings[type],
              [dim]: value
          }
      });
  };

  return (
    <div className="flex flex-col gap-3 w-full border-t border-slate-200 pt-4">
      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Varsayılan Kesitler (mm)</div>
      
      <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded border border-slate-100">
          <div className="text-xs font-semibold text-slate-700 col-span-2">Kolon</div>
          <div>
            <label className="text-[10px] text-slate-500">Genişlik (b)</label>
            <input type="number" className="w-full border rounded px-1 text-sm" 
                value={projectSettings.defaultColumn.b}
                onChange={(e) => handleDimChange('defaultColumn', 'b', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500">Yükseklik (h)</label>
            <input type="number" className="w-full border rounded px-1 text-sm" 
                value={projectSettings.defaultColumn.h}
                onChange={(e) => handleDimChange('defaultColumn', 'h', Number(e.target.value))}
            />
          </div>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded border border-slate-100">
          <div className="text-xs font-semibold text-slate-700 col-span-2">Kiriş</div>
          <div>
            <label className="text-[10px] text-slate-500">Genişlik (b)</label>
            <input type="number" className="w-full border rounded px-1 text-sm" 
                value={projectSettings.defaultBeam.b}
                onChange={(e) => handleDimChange('defaultBeam', 'b', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500">Yükseklik (h)</label>
            <input type="number" className="w-full border rounded px-1 text-sm" 
                value={projectSettings.defaultBeam.h}
                onChange={(e) => handleDimChange('defaultBeam', 'h', Number(e.target.value))}
            />
          </div>
      </div>

      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b pb-1 mt-2">Proje & Yükler</div>
      
      <div className="bg-white p-2 rounded border border-slate-100 space-y-2">
        <div>
            <label className="text-xs block text-slate-600">Kat Yüksekliği (mm)</label>
            <input type="number" className="w-full border rounded px-1 text-sm"
                value={projectSettings.storyHeight}
                onChange={(e) => handleChange('storyHeight', Number(e.target.value))}
            />
        </div>

        <div>
                <label className="text-xs block text-slate-600">Döşeme Kalınlığı (mm)</label>
                <input type="number" className="w-full border rounded px-1 text-sm"
                    value={projectSettings.slabThickness}
                    onChange={(e) => handleChange('slabThickness', Number(e.target.value))}
                />
        </div>
        <div>
                <label className="text-xs block text-slate-600">Döşeme Ek Ölü Yük (g - kN/m²)</label>
                <input type="number" className="w-full border rounded px-1 text-sm"
                    value={projectSettings.slabDeadLoad}
                    onChange={(e) => handleChange('slabDeadLoad', Number(e.target.value))}
                />
        </div>
        <div>
                <label className="text-xs block text-slate-600">Hareketli Yük (q - kN/m²)</label>
                <input type="number" className="w-full border rounded px-1 text-sm"
                    value={projectSettings.slabLiveLoad}
                    onChange={(e) => handleChange('slabLiveLoad', Number(e.target.value))}
                />
        </div>
        <div>
                <label className="text-xs block text-slate-600">Yük Genişliği (m)</label>
                <input type="number" className="w-full border rounded px-1 text-sm"
                    value={projectSettings.tributaryWidth}
                    onChange={(e) => handleChange('tributaryWidth', Number(e.target.value))}
                />
        </div>
      </div>
    </div>
  );
};