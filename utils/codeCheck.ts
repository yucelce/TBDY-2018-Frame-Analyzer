import { Element, Node, ElementType } from '../types';

/**
 * Pekleşmeli Moment (Mpr) Hesaplayıcısı (Yaklaşık)
 * TBDY gereği 1.25 fyk üzerinden hesaplanmalıdır.
 * Not: Gerçek uygulamada donatı çapı ve adedi girilmelidir.
 * Burada kesit boyutları ve varsayılan bir donatı oranı (rho) üzerinden tahmin yapılır.
 */
const calculateMpr = (element: Element): number => {
    const { fyk } = element.material;
    const { b, h, rho = 0.01 } = element.section; // Varsayılan %1 donatı
    const d = h - 40; // Faydalı yükseklik (paspayı 40mm)

    // As hesabı
    const As = b * h * rho;

    // Basitleştirilmiş Taşıma Gücü (Dikdörtgen blok):
    // Mpr ~ As * 1.25 * fyk * (d - a/2)
    // a = (As * 1.25 * fyk) / (0.85 * fck * b)
    // Ancak bu çok detaylı. Basit bir moment kapasitesi yaklaşımı kullanalım:
    // M_capacity approx 0.9 * As * fy * d.
    // TBDY için Mpr approx 1.25 * M_design_capacity (kabaca)
    
    // Daha bilimsel yaklaşım (Donatının aktığı varsayımıyla):
    const fyd = fyk; // Malzeme katsayısı olmadan, karakteristik üzerinden artırım yapıyoruz
    const tensileForce = As * (1.25 * fyd); // 1.25 katı
    const leverArm = 0.9 * d; // Yaklaşık kaldıraç kolu

    return tensileForce * leverArm; // Nmm
};

/**
 * TBDY 2018 Kapasite Kontrollerini Çalıştırır
 */
export const performCodeChecks = (nodes: Node[], elements: Element[]): Element[] => {
    
    // 1. Mpr Değerlerini Hesapla
    const elementsWithCapacity = elements.map(el => ({
        ...el,
        Mpr: calculateMpr(el)
    }));

    return elementsWithCapacity.map(el => {
        if (!el.results) return el;

        const details: string[] = [];
        let isShearSafe = true;
        let isStrongColumn = true;
        let ve = 0;

        const L = Math.sqrt(
            Math.pow(nodes.find(n=>n.id===el.nodeEndId)!.x - nodes.find(n=>n.id===el.nodeStartId)!.x, 2) +
            Math.pow(nodes.find(n=>n.id===el.nodeEndId)!.y - nodes.find(n=>n.id===el.nodeStartId)!.y, 2)
        );

        // --- KOLON KONTROLLERİ ---
        if (el.type === 'COLUMN') {
            // TBDY 7.3.7: Kolon Kesme Güvenliği (Ve = (Malt + Must) / ln)
            // Kolonun alt ve üst uçlarındaki PEKLEŞMELİ moment kapasiteleri toplamı.
            // Güvenli tarafta kalmak için Mpr değerlerini direkt topluyoruz.
            // Gerçek analizde düğüm noktasındaki kirişlerin kapasiteleri ile sınırlanabilir (7.3.7.2),
            // ancak burada basitleştirilmiş (7.3.7.1) konservatif yaklaşım yapıyoruz.
            
            const Mpr_bottom = el.Mpr; 
            const Mpr_top = el.Mpr;
            
            // ln: Serbest açıklık (düğüm boyutları düşülmeden basitçe L alındı)
            ve = (Mpr_bottom + Mpr_top) / L;

            // Kesme Kapasitesi (Vr)
            // Vr = Vc + Vw (Beton + Donatı)
            // Nd < 0.05 Ac fck ise Vc = 0 (Kritik Kural)
            
            const Ac = el.section.b * el.section.h;
            const Nd = Math.abs(el.results.N); // Eksenel yük (basınç/çekme)
            
            // Beton Kesme Dayanımı (TS500 Yaklaşımı)
            // Vcr = 0.65 * fctd * b * d (fctd ~ 0.35 * sqrt(fck) / 1.5) -> Kabaca
            // Burada basit formül: Vc = 0.52 * fctd * b * d * (1 + Gamma * Nd/Ac)
            // Gösterim amaçlı basitleştirilmiş bir V_design (Kapasite) tanımlayalım.
            // Varsayılan etriye ile V_capacity hesaplayalım:
            const V_capacity = 0.25 * Math.sqrt(el.material.fck) * el.section.b * (el.section.h * 0.9); // Newton (Basit empirik)

            // Kritik Kural: Eksenel yük çok düşükse kesme performansı düşer (TBDY)
            let final_capacity = V_capacity;
            if (el.results.N > 0) { // Çekme durumu
                 final_capacity *= 0.5; // Çekmede kesme kapasitesi azalır
                 details.push("Çekme kuvveti mevcut, kesme kapasitesi düşürüldü.");
            }
            if (Nd < 0.05 * Ac * el.material.fck && el.results.N < 0) {
                 // Basınç düşükse Vc ihmal edilebilir ama TBDY tam olarak böyle demez, 
                 // TBDY 7.3.7.6 -> Ve > 0.5 Vr ise ve Nd < ... ise Vc=0.
                 details.push("Düşük eksenel yük uyarısı.");
            }

            // Kontrol
            if (Math.abs(el.results.V) > final_capacity) { // Statik V kontrolü
                 isShearSafe = false;
                 details.push(`Statik Kesme Yetersiz: Vd (${Math.round(el.results.V)}) > Vr (${Math.round(final_capacity)})`);
            }
            if (ve > final_capacity) { // Kapasite tasarımına göre kontrol
                 isShearSafe = false;
                 details.push(`Kapasite Kesme Yetersiz (TBDY): Ve (${Math.round(ve)}) > Vr (${Math.round(final_capacity)})`);
            }

            // Güçlü Kolon Kontrolü (B.K.K)
            // Bir düğüm noktasında (Mcol_u + Mcol_a) >= 1.2 (Mbeam_sol + Mbeam_sag)
            // Bu kontrol global topolojiyi bilmeyi gerektirir.
            // Bu fonksiyon eleman bazlı çalıştığı için, bu kontrolü "Solver" sonrası
            // tüm sistemi tarayan ayrı bir fonksiyonda yapmak daha doğru olur.
            // Şimdilik placeholder bırakıyoruz.
        } 
        
        // --- KİRİŞ KONTROLLERİ ---
        else if (el.type === 'BEAM') {
            ve = (el.Mpr + el.Mpr) / L + (el.results.V); // Düşey yük katkısı yaklaşık eklenir (V_g+q)
             // Kirişlerde genelde etriye sorunu kontrol edilir.
             // Burada basit bir sınır kontrolü yapalım.
             const V_limit = 0.22 * el.material.fck * el.section.b * (el.section.h * 0.9); // Maksimum kesme sınırı
             if (ve > V_limit) {
                 isShearSafe = false;
                 details.push("Kesit Boyutları Yetersiz (V > Vmax)");
             }
        }

        return {
            ...el,
            designCheck: {
                isShearSafe,
                isStrongColumn, // Bu aşamada true, globalde kontrol edilecek
                ve,
                vDesign: Math.abs(el.results.V),
                details
            }
        };
    });
};