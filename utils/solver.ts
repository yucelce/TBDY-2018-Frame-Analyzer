import * as math from 'mathjs';
import { Node, Element, InternalForces } from '../types';

const DOFS_PER_NODE = 3;

export const solveSystem = (nodes: Node[], elements: Element[]): { updatedNodes: Node[], updatedElements: Element[] } => {
  const nodeCount = nodes.length;
  const systemSize = nodeCount * DOFS_PER_NODE;

  if (nodeCount === 0 || elements.length === 0) {
    throw new Error("Sistemde düğüm veya eleman bulunmamaktadır.");
  }

  const nodeIndexMap = new Map<string, number>();
  nodes.forEach((node, index) => {
    nodeIndexMap.set(node.id, index);
  });

  let K_global = math.zeros(systemSize, systemSize) as math.Matrix;
  let F_global = math.zeros(systemSize, 1) as math.Matrix;

  // 1. Düğüm Yüklerini Global Vektöre Ekle
  nodes.forEach((node, i) => {
    const idx = i * DOFS_PER_NODE;
    F_global.set([idx, 0], node.loads.fx);
    F_global.set([idx + 1, 0], node.loads.fy);
    F_global.set([idx + 2, 0], node.loads.mz);
  });

  // 2. Eleman İşlemleri (Rijitlik + Yayılı Yükler)
  elements.forEach(el => {
    const nStart = nodes.find(n => n.id === el.nodeStartId);
    const nEnd = nodes.find(n => n.id === el.nodeEndId);

    if (!nStart || !nEnd) return;

    const startIdx = nodeIndexMap.get(nStart.id)! * DOFS_PER_NODE;
    const endIdx = nodeIndexMap.get(nEnd.id)! * DOFS_PER_NODE;

    const dx = nEnd.x - nStart.x;
    const dy = nEnd.y - nStart.y;
    const L = Math.sqrt(dx * dx + dy * dy);
    
    if (L === 0) return;

    const c = dx / L;
    const s = dy / L;

    const { E } = el.material;
    const { A, I } = el.section;

    // Lokal Rijitlik Matrisi (k_local)
    const k_local_arr = [
        [E*A/L, 0, 0, -E*A/L, 0, 0],
        [0, 12*E*I/Math.pow(L,3), 6*E*I/Math.pow(L,2), 0, -12*E*I/Math.pow(L,3), 6*E*I/Math.pow(L,2)],
        [0, 6*E*I/Math.pow(L,2), 4*E*I/L, 0, -6*E*I/Math.pow(L,2), 2*E*I/L],
        [-E*A/L, 0, 0, E*A/L, 0, 0],
        [0, -12*E*I/Math.pow(L,3), -6*E*I/Math.pow(L,2), 0, 12*E*I/Math.pow(L,3), -6*E*I/Math.pow(L,2)],
        [0, 6*E*I/Math.pow(L,2), 2*E*I/L, 0, -6*E*I/Math.pow(L,2), 4*E*I/L]
    ];
    const k_local = math.matrix(k_local_arr);

    // Transformasyon Matrisi (T)
    const T_arr = [
        [c, s, 0, 0, 0, 0],
        [-s, c, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, c, s, 0],
        [0, 0, 0, -s, c, 0],
        [0, 0, 0, 0, 0, 1]
    ];
    const T = math.matrix(T_arr);

    // Global Eleman Rijitlik
    const k_global = math.multiply(math.multiply(math.transpose(T), k_local), T) as math.Matrix;

    // Sisteme Ekleme (Assembly)
    const indices = [startIdx, startIdx+1, startIdx+2, endIdx, endIdx+1, endIdx+2];
    for(let r=0; r<6; r++){
        for(let col=0; col<6; col++){
            const currentVal = K_global.get([indices[r], indices[col]]);
            const addVal = k_global.get([r, col]);
            K_global.set([indices[r], indices[col]], currentVal + addVal);
        }
    }

    // --- YAYILI YÜK İŞLEMLERİ (Fixed End Forces) ---
    // Eğer eleman üzerinde yayılı yük (w) varsa, bunu eşdeğer düğüm yüklerine çevirip F_global'e ekle.
    if (el.loads && el.loads.w !== 0) {
        const w = el.loads.w; // N/mm (Local y yönünde aşağı doğru negatif olmalı ama kullanıcı pozitif girer, biz formülde yönü ayarlarız)
        // Kullanıcı girdisi: +w yerçekimi yönünde (aşağı) varsayılır.
        // Lokal koordinatlarda +y yukarıdır. Bu yüzden -w kullanacağız.
        const w_local = -w; 

        // Ankastre Uç Kuvvetleri (Fixed End Actions)
        // Sol Uç (Start): Fy = wL/2, M = wL^2/12
        // Sağ Uç (End):   Fy = wL/2, M = -wL^2/12
        
        const fem_fy_start = (w_local * L) / 2;
        const fem_m_start = (w_local * L * L) / 12;
        const fem_fy_end = (w_local * L) / 2;
        const fem_m_end = -(w_local * L * L) / 12;

        // Lokal Ankastre Kuvvet Vektörü (f_fixed_local)
        // [fx1, fy1, m1, fx2, fy2, m2]
        const f_fixed_local = math.matrix([
            [0],
            [fem_fy_start],
            [fem_m_start],
            [0],
            [fem_fy_end],
            [fem_m_end]
        ]);

        // Global Eşdeğer Düğüm Yükleri = - (Global Ankastre Kuvvetleri)
        // F_eq_global = - T^T * f_fixed_local
        // ANCAK: Solver mantığında, "Düğümlere etkiyen dış yükler" F vektörüdür.
        // Ankastre uç kuvvetlerinin tersi, düğümlere etkiyen dış yüke eşdeğerdir.
        
        const f_fixed_global = math.multiply(math.transpose(T), f_fixed_local) as math.Matrix;
        
        // Bu kuvvetlerin tersini Global Yük Vektörüne (F_global) EKLE.
        // (Çünkü matris denklemi K*d = F_external + F_equivalent)
        for(let r=0; r<6; r++){
             const currentLoad = F_global.get([indices[r], 0]);
             // Eşdeğer yük = - (Ankastre Reaksiyonu)
             const eqLoad = -1 * f_fixed_global.get([r, 0]);
             F_global.set([indices[r], 0], currentLoad + eqLoad);
        }
    }
  });

  // 3. Sınır Şartları ve Çözüm
  const freeIndices: number[] = [];
  nodes.forEach((node, i) => {
    const idx = i * DOFS_PER_NODE;
    if (!node.isFixed[0]) freeIndices.push(idx);
    if (!node.isFixed[1]) freeIndices.push(idx + 1);
    if (!node.isFixed[2]) freeIndices.push(idx + 2);
  });

  if (freeIndices.length === 0) return { updatedNodes: nodes, updatedElements: elements };

  const K_reduced = math.zeros(freeIndices.length, freeIndices.length) as math.Matrix;
  const F_reduced = math.zeros(freeIndices.length, 1) as math.Matrix;

  for(let i=0; i<freeIndices.length; i++){
      F_reduced.set([i, 0], F_global.get([freeIndices[i], 0]));
      for(let j=0; j<freeIndices.length; j++){
          K_reduced.set([i, j], K_global.get([freeIndices[i], freeIndices[j]]));
      }
  }

  let d_reduced;
  try {
      const K_inv = math.inv(K_reduced);
      d_reduced = math.multiply(K_inv, F_reduced);
  } catch (error) {
      throw new Error("Sistem stabil değil.");
  }

  const d_global = math.zeros(systemSize, 1) as math.Matrix;
  for(let i=0; i<freeIndices.length; i++){
      d_global.set([freeIndices[i], 0], (d_reduced as math.Matrix).get([i, 0]));
  }

  // 4. Sonuçları Geri Yaz
  const updatedNodes = nodes.map((node, i) => {
      const idx = i * DOFS_PER_NODE;
      return {
          ...node,
          displacements: {
              dx: d_global.get([idx, 0]),
              dy: d_global.get([idx + 1, 0]),
              rot: d_global.get([idx + 2, 0])
          }
      };
  });

  const updatedElements = elements.map(el => {
      const nStart = updatedNodes.find(n => n.id === el.nodeStartId)!;
      const nEnd = updatedNodes.find(n => n.id === el.nodeEndId)!;

      const dx = nEnd.x - nStart.x;
      const dy = nEnd.y - nStart.y;
      const L = Math.sqrt(dx * dx + dy * dy);
      const c = dx / L;
      const s = dy / L;

      const T_arr = [
          [c, s, 0, 0, 0, 0],
          [-s, c, 0, 0, 0, 0],
          [0, 0, 1, 0, 0, 0],
          [0, 0, 0, c, s, 0],
          [0, 0, 0, -s, c, 0],
          [0, 0, 0, 0, 0, 1]
      ];
      const T = math.matrix(T_arr);

      const idx1 = nodeIndexMap.get(nStart.id)! * DOFS_PER_NODE;
      const idx2 = nodeIndexMap.get(nEnd.id)! * DOFS_PER_NODE;

      const d_ele_global = math.matrix([
          [d_global.get([idx1, 0])],
          [d_global.get([idx1 + 1, 0])],
          [d_global.get([idx1 + 2, 0])],
          [d_global.get([idx2, 0])],
          [d_global.get([idx2 + 1, 0])],
          [d_global.get([idx2 + 2, 0])]
      ]);

      const d_local = math.multiply(T, d_ele_global) as math.Matrix;

      const { E } = el.material;
      const { A, I } = el.section;
      const k_local_arr = [
        [E*A/L, 0, 0, -E*A/L, 0, 0],
        [0, 12*E*I/Math.pow(L,3), 6*E*I/Math.pow(L,2), 0, -12*E*I/Math.pow(L,3), 6*E*I/Math.pow(L,2)],
        [0, 6*E*I/Math.pow(L,2), 4*E*I/L, 0, -6*E*I/Math.pow(L,2), 2*E*I/L],
        [-E*A/L, 0, 0, E*A/L, 0, 0],
        [0, -12*E*I/Math.pow(L,3), -6*E*I/Math.pow(L,2), 0, 12*E*I/Math.pow(L,3), -6*E*I/Math.pow(L,2)],
        [0, 6*E*I/Math.pow(L,2), 2*E*I/L, 0, -6*E*I/Math.pow(L,2), 4*E*I/L]
      ];
      const k_local = math.matrix(k_local_arr);

      // Çubuk Uç Kuvvetleri (f = k*d + f_fixed)
      // Süperpozisyon: Deplasmanlardan gelen kuvvetler + Ankastre Yüklerden gelen kuvvetler
      
      let forces = math.multiply(k_local, d_local) as math.Matrix;

      if (el.loads && el.loads.w !== 0) {
          const w_local = -el.loads.w;
          const fem_fy_start = (w_local * L) / 2;
          const fem_m_start = (w_local * L * L) / 12;
          const fem_fy_end = (w_local * L) / 2;
          const fem_m_end = -(w_local * L * L) / 12;

          const f_fixed_local = math.matrix([
            [0],
            [fem_fy_start],
            [fem_m_start],
            [0],
            [fem_fy_end],
            [fem_m_end]
          ]);
          
          forces = math.add(forces, f_fixed_local) as math.Matrix;
      }

      const results: InternalForces = {
          N: forces.get([3, 0]), 
          V: forces.get([4, 0]), 
          M_start: forces.get([2, 0]), 
          M_end: forces.get([5, 0]) 
      };

      return { ...el, results };
  });

  return { updatedNodes, updatedElements };
};