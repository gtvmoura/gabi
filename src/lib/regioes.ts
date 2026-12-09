import type { Indexed } from '../data/manifest';
import { groupChain } from '../data/manifest';
import { musculos, resolver } from '../content';

export type MacroRegiao = 'ms' | 'mi' | 'tronco' | 'cabeca';
export const MACRO: { id: MacroRegiao; nome: string }[] = [
  { id: 'ms', nome: 'Membro superior' }, { id: 'mi', nome: 'Membro inferior' }, { id: 'tronco', nome: 'Tronco' }, { id: 'cabeca', nome: 'Cabeça e pescoço' },
];
const MAPA: [RegExp, MacroRegiao][] = [
  [/upper limb|pectoral girdle/i, 'ms'], [/lower limb|pelvic girdle/i, 'mi'],
  [/Cervical part|Cranial part|Cranium|head|Laryngeal|Nasal|Teeth|ear|Auditory/i, 'cabeca'],
  [/Abdominal|Dorsal|Thoracic|Pelvic|Vertebral|thorax|pelvis/i, 'tronco'],
];
const cache = new Map<string, MacroRegiao | null>();
/** Grande região de uma chave (pela hierarquia do modelo). */
export function macroDe(key: string, m: Indexed): MacroRegiao | null {
  if (cache.has(key)) return cache.get(key)!;
  let out: MacroRegiao | null = null;
  const si = resolver(key, m)[0];
  if (si !== undefined) {
    const chain = groupChain(m, m.structs[si].g).join(' | ');
    for (const [re, r] of MAPA) if (re.test(chain)) { out = r; break; }
  }
  cache.set(key, out);
  return out;
}

/** Sub-região muscular: um recorte da grande região (ex.: antebraço dentro de membro superior).
 *  Um músculo pertence à sub-região se a sua chave bate em `chaves` (tem prioridade) ou se a cadeia
 *  de grupos do modelo (a mesma usada em `macroDe`) bate em `re`. Cada músculo cai em no máximo uma. */
export interface SubRegiao { id: string; macro: MacroRegiao; nome: string; re: RegExp; chaves?: RegExp }
export const SUBREGIOES: SubRegiao[] = [
  { id: 'ombro', macro: 'ms', nome: 'Ombro e cintura escapular', re: /Scapulohumeral/i, chaves: /^(Pectoralis (major|minor) muscle|Serratus anterior muscle|Subclavius muscle|Trapezius muscle|Latissimus dorsi muscle|Levator scapulae|Rhomboid (major|minor) muscle)$/i },
  { id: 'braco', macro: 'ms', nome: 'Braço', re: /compartment of arm/i },
  { id: 'antebraco-ant', macro: 'ms', nome: 'Antebraço anterior', re: /anterior compartment of forearm/i },
  { id: 'antebraco-post', macro: 'ms', nome: 'Antebraço posterior', re: /posterior compartment of forearm/i },
  { id: 'mao', macro: 'ms', nome: 'Mão', re: /Muscles of hand/i },
  { id: 'gluteos', macro: 'mi', nome: 'Glúteos', re: /gluteal muscles/i },
  { id: 'coxa-ant', macro: 'mi', nome: 'Coxa anterior', re: /Anterior compartment of thigh/i, chaves: /^Iliopsoas muscle$/i },
  { id: 'coxa-medpost', macro: 'mi', nome: 'Coxa medial e posterior', re: /(Medial|Posterior) compartment of thigh/i },
  { id: 'perna-antlat', macro: 'mi', nome: 'Perna anterior e lateral', re: /(Anterior|Lateral) compartment of leg/i },
  { id: 'perna-post', macro: 'mi', nome: 'Perna posterior', re: /Posterior compartment of leg/i },
  { id: 'pe', macro: 'mi', nome: 'Pé', re: /Muscles of foot/i },
  { id: 'torax', macro: 'tronco', nome: 'Tórax', re: /Muscles of thorax|Thoracic part of muscular/i },
  { id: 'abdome', macro: 'tronco', nome: 'Abdome', re: /Muscles of abdomen/i },
  { id: 'dorso', macro: 'tronco', nome: 'Dorso profundo', re: /Erector|Transversospinal|Suboccipital|Epaxial|Spinotransversales|Interspinales/i, chaves: /^Intertransversarii/i },
  { id: 'pescoco', macro: 'cabeca', nome: 'Pescoço', re: /Muscles of neck/i },
  { id: 'face', macro: 'cabeca', nome: 'Face (mímica)', re: /Facial muscles|Epicranius/i },
  { id: 'mastigacao', macro: 'cabeca', nome: 'Mastigação', re: /Masticatory/i },
];
const subCache = new Map<string, string | null>();
/** Sub-região muscular de uma chave (ou null). Não altera `macroDe`: o peitoral maior, por exemplo,
 *  continua "tronco" ali, mas aqui entra em "Ombro e cintura escapular". */
export function subDe(key: string, m: Indexed): string | null {
  if (subCache.has(key)) return subCache.get(key)!;
  let out: string | null = null;
  const si = resolver(key, m)[0];
  if (si !== undefined) {
    out = SUBREGIOES.find((s) => s.chaves?.test(key))?.id ?? null;
    if (!out) {
      const chain = groupChain(m, m.structs[si].g).join(' | ');
      out = SUBREGIOES.find((s) => s.re.test(chain))?.id ?? null;
    }
  }
  subCache.set(key, out);
  return out;
}
export const subPorId = (id: string | null | undefined): SubRegiao | undefined => (id ? SUBREGIOES.find((s) => s.id === id) : undefined);
/** Sub-regiões de uma grande região que têm ao menos 4 músculos com estrutura 3D (com a contagem real). */
export function subsDe(macro: MacroRegiao, m: Indexed): (SubRegiao & { n: number })[] {
  const conta = new Map<string, number>();
  for (const k of musculos.keys()) { const s = subDe(k, m); if (s) conta.set(s, (conta.get(s) ?? 0) + 1); }
  return SUBREGIOES.filter((s) => s.macro === macro && (conta.get(s.id) ?? 0) >= 4).map((s) => ({ ...s, n: conta.get(s.id)! }));
}
/** Rótulo "Todo o …" (com a concordância certa) para a opção que não recorta a grande região. */
export const todoDe = (macro: MacroRegiao): string => macro === 'cabeca' ? 'Toda a cabeça e pescoço' : `Todo o ${MACRO.find((r) => r.id === macro)!.nome.toLowerCase()}`;

/** Regiões "de consultório": caixas no espaço do modelo (metros; y para cima, |x| = distância da linha média). */
export interface Regiao { id: string; nome: string; desc: string; box: [number, number, number, number]; view?: 'anterior' | 'posterior' }
export const REGIOES: Regiao[] = [
  { id: 'cabeca', nome: 'Cabeça e pescoço', desc: 'Crânio, face, ATM, cervical', box: [0, 0.14, 1.4, 1.8] },
  { id: 'ombro', nome: 'Ombro', desc: 'Cintura escapular e glenoumeral', box: [0.04, 0.3, 1.24, 1.5] },
  { id: 'braco', nome: 'Braço e cotovelo', desc: 'Úmero, cotovelo', box: [0.13, 0.36, 1.0, 1.33] },
  { id: 'antebraco', nome: 'Antebraço, punho e mão', desc: 'Rádio, ulna, carpo, dedos', box: [0.16, 0.5, 0.6, 1.12] },
  { id: 'torax', nome: 'Tórax', desc: 'Costelas, esterno, respiração', box: [0, 0.2, 1.08, 1.45] },
  { id: 'coluna', nome: 'Coluna e abdome', desc: 'Coluna toracolombar e parede abdominal', box: [0, 0.19, 0.9, 1.42], view: 'posterior' },
  { id: 'quadril', nome: 'Pelve e quadril', desc: 'Osso do quadril, sacro, glúteos', box: [0, 0.25, 0.76, 1.08] },
  { id: 'coxa', nome: 'Coxa e joelho', desc: 'Fêmur, patela, ligamentos do joelho', box: [0, 0.26, 0.38, 0.92] },
  { id: 'perna', nome: 'Perna, tornozelo e pé', desc: 'Tíbia, fíbula, tarso, arcos do pé', box: [0, 0.3, -0.02, 0.5] },
];

export function structsDaRegiao(r: Regiao, m: Indexed): number[] {
  const out: number[] = [];
  const [x0, x1, y0, y1] = r.box;
  m.structs.forEach((s, si) => {
    for (const id of Object.values(s.m)) {
      if (!id) continue;
      const c = m.meshes[id].c, ax = Math.abs(c[0]);
      if (ax >= x0 && ax <= x1 && c[1] >= y0 && c[1] <= y1) { out.push(si); break; }
    }
  });
  return out;
}
