import { describe, expect, it } from 'vitest';
import {
  CLE, CLE_CORROMPUE, CLE_SECOURS, VERSION_SAUVEGARDE, charger, decoder, ecrire, exporter, importer, memoireStockage, sauvegardeNeuve, type Stockage,
} from '../src/core/sauvegarde';
import { repondre } from '../src/core/srs';

const T = new Date('2026-11-28T10:00:00').getTime();

describe('sauvegarde versionnée', () => {
  it('aller-retour sans perte', () => {
    const s = sauvegardeNeuve(T);
    s.niveau = 'cr';
    s.dateExamen = '2027-01-15';
    s.cartes['pri-001'] = repondre(undefined, true, T);
    s.historique.push({ date: T, niveau: 'cr', score: 33, total: 40, dureeMs: 1000, parTheme: [{ theme: 'principes', justes: 9, total: 11 }], erreurs: ['pri-002'] });
    const st = memoireStockage();
    expect(ecrire(st, s)).toBe(true);
    expect(charger(st, T).sauvegarde).toEqual(s);
  });

  it('premier lancement : sauvegarde neuve, rien de récupéré', () => {
    const r = charger(memoireStockage(), T);
    expect(r.recuperee).toBe(false);
    expect(r.sauvegarde.niveau).toBeNull();
    expect(r.sauvegarde.version).toBe(VERSION_SAUVEGARDE);
  });

  it('migre une sauvegarde v1 du prototype', () => {
    const v1 = JSON.stringify({ version: 1, niveau: 'csp', creeLe: 123, progression: { 'his-001': { boite: 3, vues: 4, justes: 3 } }, examens: [] });
    const s = decoder(v1, T)!;
    expect(s.version).toBe(VERSION_SAUVEGARDE);
    expect(s.niveau).toBe('csp');
    expect(s.cartes['his-001']).toMatchObject({ boite: 3, vues: 4, justes: 3, derniereJuste: true });
    expect(s.reglages.theme).toBe('auto');
  });

  it('refuse une version future plutôt que de l’écraser à l’aveugle', () => {
    expect(decoder(JSON.stringify({ version: 99 }), T)).toBeNull();
  });

  it('JSON corrompu : restaure la copie de secours et conserve la version abîmée', () => {
    const st = memoireStockage();
    const bonne = sauvegardeNeuve(T);
    bonne.niveau = 'csp';
    ecrire(st, bonne);
    const deuxieme = { ...bonne, dateExamen: '2027-02-01' };
    ecrire(st, deuxieme); // la première devient la copie de secours
    st.setItem(CLE, '{"version":2,"cartes":{tronqué');
    const r = charger(st, T);
    expect(r.recuperee).toBe(true);
    expect(r.sauvegarde.niveau).toBe('csp');
    expect(st.getItem(CLE_CORROMPUE)).toContain('tronqué');
  });

  it('JSON corrompu sans secours : repart de zéro sans planter', () => {
    const st = memoireStockage();
    st.setItem(CLE, 'pas du json');
    const r = charger(st, T);
    expect(r.recuperee).toBe(true);
    expect(r.sauvegarde.niveau).toBeNull();
  });

  it('écarte les champs invalides au lieu d’échouer', () => {
    const s = decoder(JSON.stringify({
      version: 2, niveau: 'xx', dateExamen: 'demain', creeLe: 1,
      cartes: { ok: { boite: 1, due: 2, vues: 1, justes: 1, derniere: 3, derniereJuste: true }, ko: { boite: 'deux' } },
      historique: [{ score: 30, date: 1, parTheme: [] }, { pasbon: true }], reglages: { theme: 'fluo', sons: false }, joursActifs: ['2026-11-27', 4],
    }), T)!;
    expect(s.niveau).toBeNull();
    expect(s.dateExamen).toBeNull();
    expect(Object.keys(s.cartes)).toEqual(['ok']);
    expect(s.historique).toHaveLength(1);
    expect(s.reglages).toEqual({ theme: 'auto', texte: 'normal', sons: false, animations: true });
    expect(s.joursActifs).toEqual(['2026-11-27']);
  });

  it('stockage indisponible (navigation privée, quota) : l’app continue', () => {
    const casse: Stockage = { getItem: () => { throw new Error('refusé'); }, setItem: () => { throw new Error('plein'); }, removeItem: () => undefined };
    expect(charger(casse, T).sauvegarde.version).toBe(VERSION_SAUVEGARDE);
    expect(ecrire(casse, sauvegardeNeuve(T))).toBe(false);
  });

  it('export / import entre appareils', () => {
    const s = sauvegardeNeuve(T);
    s.niveau = 'cr';
    s.cartes['dro-001'] = repondre(undefined, false, T);
    const s2 = importer(exporter(s), T);
    expect(s2).toEqual(s);
    expect(importer('{"version":2}', T)).toBeNull();
    expect(importer('n’importe quoi', T)).toBeNull();
  });

  it('la copie de secours n’est alimentée que par une version valide', () => {
    const st = memoireStockage();
    st.setItem(CLE, 'abîmé');
    ecrire(st, sauvegardeNeuve(T));
    expect(st.getItem(CLE_SECOURS)).toBeNull();
  });
});
