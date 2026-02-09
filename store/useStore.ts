import { create } from 'zustand';
import { Node, Element, ToolMode, Material, ProjectSettings, Section } from '../types';
import { solveSystem } from '../utils/solver';
import { performCodeChecks } from '../utils/codeCheck';
import { v4 as uuidv4 } from 'uuid';

interface AppState {
  nodes: Node[];
  elements: Element[];
  toolMode: ToolMode;
  selectedNodeId: string | null;
  selectedElementId: string | null;
  
  // Settings
  projectSettings: ProjectSettings;
  defaultMaterial: Material;

  // Actions
  setToolMode: (mode: ToolMode) => void;
  updateSettings: (settings: Partial<ProjectSettings>) => void;
  
  addNode: (x: number, y: number) => void;
  updateNodeLoad: (id: string, fx: number, fy: number, mz: number) => void;
  
  addElement: (n1Id: string, n2Id: string, type: 'BEAM' | 'COLUMN') => void;
  updateElement: (id: string, updates: Partial<Element> | { section: Section } | { loads: { w: number } }) => void;
  
  toggleNodeSupport: (id: string, type: 'FIXED' | 'PINNED' | 'FREE') => void;
  selectObject: (type: 'NODE' | 'ELEMENT' | null, id: string | null) => void;
  
  runAnalysis: () => void;
  clearAnalysis: () => void;
  reset: () => void;
}

const DEFAULT_MAT: Material = { name: 'C30/S420', E: 32000, fck: 30, fyk: 420 };

const INITIAL_SETTINGS: ProjectSettings = {
    defaultColumn: { b: 500, h: 500 }, // mm
    defaultBeam: { b: 300, h: 600 },   // mm
    storyHeight: 3000,                 // mm
    slabThickness: 150,                // mm
    slabDeadLoad: 1.5,                 // kN/m2 (Ek ölü yük)
    slabLiveLoad: 2.0,                 // kN/m2 (Hareketli yük)
    tributaryWidth: 4.0,               // m (Kirişin yük aldığı genişlik)
};

// Kesit özelliklerini (I, A) hesaplayan yardımcı fonksiyon
const calcSectionProps = (b: number, h: number) => ({
    b, h,
    A: b * h,
    I: (b * Math.pow(h, 3)) / 12
});

export const useStore = create<AppState>((set, get) => ({
  nodes: [],
  elements: [],
  toolMode: ToolMode.SELECT,
  selectedNodeId: null,
  selectedElementId: null,
  defaultMaterial: DEFAULT_MAT,
  projectSettings: INITIAL_SETTINGS,

  setToolMode: (mode) => set({ toolMode: mode, selectedNodeId: null, selectedElementId: null }),

  updateSettings: (newSettings) => set(state => ({
      projectSettings: { ...state.projectSettings, ...newSettings }
  })),

  addNode: (x, y) => {
    const newNode: Node = {
      id: uuidv4(),
      x,
      y,
      isFixed: [false, false, false],
      loads: { fx: 0, fy: 0, mz: 0 },
      displacements: { dx: 0, dy: 0, rot: 0 }
    };
    set((state) => ({ nodes: [...state.nodes, newNode] }));
    get().clearAnalysis();
  },

  updateNodeLoad: (id, fx, fy, mz) => {
    set(state => ({
        nodes: state.nodes.map(n => n.id === id ? { ...n, loads: { fx, fy, mz } } : n)
    }));
    get().clearAnalysis();
  },

  addElement: (n1Id, n2Id, type) => {
    const { elements, defaultMaterial, projectSettings } = get();
    
    // Check duplicates
    const exists = elements.some(e => 
        (e.nodeStartId === n1Id && e.nodeEndId === n2Id) || 
        (e.nodeStartId === n2Id && e.nodeEndId === n1Id)
    );
    if(exists) return;

    // Varsayılan kesiti al
    const dims = type === 'COLUMN' ? projectSettings.defaultColumn : projectSettings.defaultBeam;
    
    // Varsayılan yayılı yükü hesapla (Sadece kirişlere)
    let w = 0;
    if (type === 'BEAM') {
        // Döşeme Yükü Hesabı (kN/m -> N/mm aynı değerdir)
        // 1.5 kN/m2 = 0.0015 N/mm2.
        // w (N/mm) = Load(kN/m2) * Width(m)
        const slabSelfWeight = (projectSettings.slabThickness / 1000) * 25; // 25 kN/m3 beton
        const totalLoadPerArea = slabSelfWeight + projectSettings.slabDeadLoad + projectSettings.slabLiveLoad;
        w = totalLoadPerArea * projectSettings.tributaryWidth; 
    }

    const newEl: Element = {
      id: uuidv4(),
      type,
      nodeStartId: n1Id,
      nodeEndId: n2Id,
      material: defaultMaterial,
      section: calcSectionProps(dims.b, dims.h),
      loads: { w } 
    };
    set(state => ({ elements: [...state.elements, newEl] }));
    get().clearAnalysis();
  },

  updateElement: (id, updates) => {
      set(state => ({
          elements: state.elements.map(el => {
              if (el.id !== id) return el;
              
              // Eğer section güncelleniyorsa I ve A'yı yeniden hesapla
              let newSection = el.section;
              if ('section' in updates && updates.section) {
                  const { b, h } = updates.section as Section;
                  newSection = calcSectionProps(b, h);
              }

              return { ...el, ...updates, section: newSection };
          })
      }));
      get().clearAnalysis();
  },

  toggleNodeSupport: (id, type) => {
    set(state => ({
      nodes: state.nodes.map(n => {
        if (n.id !== id) return n;
        let isFixed: [boolean, boolean, boolean] = [false, false, false];
        if (type === 'FIXED') isFixed = [true, true, true];
        if (type === 'PINNED') isFixed = [true, true, false];
        return { ...n, isFixed };
      })
    }));
    get().clearAnalysis();
  },

  selectObject: (type, id) => {
      if (type === 'NODE') set({ selectedNodeId: id, selectedElementId: null });
      else if (type === 'ELEMENT') set({ selectedElementId: id, selectedNodeId: null });
      else set({ selectedNodeId: null, selectedElementId: null });
  },

  runAnalysis: () => {
    try {
        const { nodes, elements } = get();
        const solved = solveSystem(nodes, elements);
        const checkedElements = performCodeChecks(solved.updatedNodes, solved.updatedElements);
        
        set({
            nodes: solved.updatedNodes,
            elements: checkedElements
        });
    } catch (e: any) {
        alert("Analiz Hatası: " + e.message);
    }
  },

  clearAnalysis: () => {
    set(state => ({
        nodes: state.nodes.map(n => ({...n, displacements: { dx:0, dy:0, rot:0 }})),
        elements: state.elements.map(e => {
            const { results, designCheck, ...rest } = e;
            return rest;
        })
    }));
  },

  reset: () => set({ nodes: [], elements: [], selectedNodeId: null, selectedElementId: null })
}));