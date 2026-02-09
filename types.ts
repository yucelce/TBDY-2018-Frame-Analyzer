export type DOF = 0 | 1; // 0 = Free, 1 = Fixed

// 1. Düğüm Noktası (Node)
export interface Node {
  id: string;
  x: number; // mm
  y: number; // mm
  isFixed: [boolean, boolean, boolean]; 
  loads: {
    fx: number; // N
    fy: number; // N
    mz: number; // Nmm
  };
  displacements: {
    dx: number; // mm
    dy: number; // mm
    rot: number; // rad
  };
}

// 2. Malzeme (Material)
export interface Material {
  name: string;
  E: number; // Elastisite Modülü (MPa / N/mm2)
  fck: number; // Beton Karakteristik Basınç Dayanımı (MPa)
  fyk: number; // Çelik Karakteristik Akma Dayanımı (MPa)
}

// 3. Kesit (Section)
// Artık her elemanın kendi kesit bilgisi eleman içinde tutulacak,
// ancak global varsayılanlar için bu interface korunabilir.
export interface Section {
  b: number; // mm
  h: number; // mm
}

// 4. Çubuk Eleman (Element)
export type ElementType = 'COLUMN' | 'BEAM';

export interface InternalForces {
  N: number; // Normal Kuvvet (N)
  V: number; // Kesme Kuvveti (N)
  M_start: number; // Başlangıç Momenti (Nmm)
  M_end: number;   // Bitiş Momenti (Nmm)
}

export interface Element {
  id: string;
  type: ElementType;
  nodeStartId: string;
  nodeEndId: string;
  material: Material;
  
  // Kesit Özellikleri (Her eleman için özel olabilir)
  section: {
    b: number; // mm
    h: number; // mm
    I: number; // mm4 (calculated)
    A: number; // mm2 (calculated)
    // Fixed: Added rho property to support code checks
    rho?: number; // Donatı oranı
  };

  // Yükleme (Döşemeden gelen yükler)
  loads: {
    w: number; // Çubuk eksenine dik Düzgün Yayılı Yük (N/mm) - (q + g)
  };

  results?: InternalForces;
  
  // TBDY Analiz Sonuçları
  designCheck?: {
    isShearSafe: boolean; 
    isStrongColumn: boolean;
    ve: number; 
    vDesign: number; 
    details: string[]; 
  }
}

// Global Ayarlar
export interface ProjectSettings {
  defaultColumn: { b: number, h: number };
  defaultBeam: { b: number, h: number };
  storyHeight: number; // mm
  slabThickness: number; // mm
  slabDeadLoad: number; // kN/m2 (Kaplama vb.)
  slabLiveLoad: number; // kN/m2 (Hareketli)
  tributaryWidth: number; // m (Çerçevenin yük aldığı döşeme genişliği)
}

// Analiz Modu
export enum ToolMode {
  SELECT = 'SELECT',
  NODE = 'NODE',
  BEAM = 'BEAM',
  COLUMN = 'COLUMN',
  SUPPORT_FIXED = 'SUPPORT_FIXED',
  SUPPORT_PINNED = 'SUPPORT_PINNED',
  LOAD = 'LOAD'
}