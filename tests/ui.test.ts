// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demarrerApp } from '../src/ui/app';
import { Etat, serieJours } from '../src/ui/etat';
import { memoireStockage } from '../src/core/sauvegarde';
import { lireRoute } from '../src/ui/routeur';
import { texteRiche } from '../src/ui/screens/fiches';
import { formaterDuree } from '../src/ui/screens/examen';
import { vraieBanque } from './aide';

vi.mock('../src/assets/embleme.svg?raw', () => ({ default: '<svg viewBox="0 0 64 64"></svg>' }));

const T = new Date('2026-11-28T10:00:00').getTime();
const n = (t: string | null | undefined) => (t ?? '').replace(/\u00a0/g, ' ');
const attendre = () => new Promise((r) => setTimeout(r, 0));

function monter(niveau: 'csp' | 'cr' | null = 'csp') {
  document.body.innerHTML = '<div id="app"></div>';
  location.hash = '';
  const st = memoireStockage();
  const etat = new Etat(vraieBanque(), st, () => T);
  if (niveau) etat.modifier((s) => { s.niveau = niveau; });
  demarrerApp(etat, document.getElementById('app')!);
  return { etat, st, app: document.getElementById('app')! };
}

async function allerA(hash: string) {
  location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await attendre();
}

beforeEach(() => { window.scrollTo = () => undefined; });

describe('interface', () => {
  it('premier lancement : redirige vers le choix du titre, puis enregistre le niveau', async () => {
    const { etat, app } = monter(null);
    await attendre();
    expect(app.querySelector('#ecran-bienvenue')).not.toBeNull();
    (app.querySelector('[data-niveau="cr"]') as HTMLButtonElement).click();
    [...app.querySelectorAll('button')].find((b) => b.textContent?.includes('Commencer'))!.click();
    await attendre();
    expect(etat.sauvegarde.niveau).toBe('cr');
    expect(app.querySelector('#ecran-accueil')).not.toBeNull();
  });

  it('accueil : les 5 thèmes et la navigation sont présents', async () => {
    const { app } = monter();
    await allerA('#/accueil');
    expect(app.querySelectorAll('[data-theme]')).toHaveLength(5);
    expect(document.querySelectorAll('.nav a')).toHaveLength(5);
    expect(document.querySelector('.nav a[aria-current="page"]')?.textContent).toContain('Accueil');
  });

  it('série : répondre affiche la correction, enregistre la carte et avance', async () => {
    const { app, etat } = monter();
    await allerA('#/serie?mode=theme&theme=institutions&graine=12');
    const enonce = n(app.querySelector('#enonce')!.textContent);
    const q = etat.banque.toutes.find((x) => x.enonce === enonce)!;
    const boutons = [...app.querySelectorAll<HTMLButtonElement>('.choix button')];
    const bon = boutons.find((b) => n(b.textContent).includes(q.choix[q.bonne]))!;
    bon.click();
    expect(app.querySelector('.verdict.ok')).not.toBeNull();
    expect(etat.sauvegarde.cartes[q.id]?.derniereJuste).toBe(true);
    (app.querySelector('#suivant') as HTMLButtonElement).click();
    expect(app.querySelector('.verdict')).toBeNull();
    expect(n(app.querySelector('#enonce')!.textContent)).not.toBe(enonce);
  });

  it('série : une mauvaise réponse montre la bonne réponse et l’explication', async () => {
    const { app, etat } = monter();
    await allerA('#/serie?mode=situations&graine=3');
    const enonce = n(app.querySelector('#enonce')!.textContent);
    const q = etat.banque.toutes.find((x) => x.enonce === enonce)!;
    const mauvais = [...app.querySelectorAll<HTMLButtonElement>('.choix button')].find((b) => !n(b.textContent).includes(q.choix[q.bonne]))!;
    mauvais.click();
    const v = app.querySelector('.verdict.ko')!;
    expect(n(v.textContent)).toContain(q.choix[q.bonne]);
    expect(n(v.textContent)).toContain(q.explication);
  });

  it('examen : démarre, persiste les réponses, et peut être repris', async () => {
    const { app, etat } = monter();
    await allerA('#/examen');
    (app.querySelector('#demarrer-examen') as HTMLButtonElement).click();
    await attendre();
    expect(etat.sauvegarde.enCours?.questions).toHaveLength(40);
    (app.querySelector('.choix button[data-choix="2"]') as HTMLButtonElement).click();
    expect(etat.sauvegarde.enCours?.reponses[0]).toBe(2);
    await allerA('#/accueil');
    await allerA('#/examen');
    expect(app.querySelector('#ecran-examen')).not.toBeNull();
    expect(app.querySelector('.choix button[aria-pressed="true"]')?.getAttribute('data-choix')).toBe('2');
  });

  it('fiches : liste des thèmes puis fiche détaillée avec du gras sûr', async () => {
    const { app } = monter();
    await allerA('#/fiches');
    expect(app.querySelectorAll('a.theme-carte')).toHaveLength(5);
    await allerA('#/fiches/institutions');
    expect(app.querySelectorAll('article.fiche').length).toBe(3);
    expect(app.querySelector('article.fiche strong')).not.toBeNull();
  });

  it('profil : le mode sombre s’applique au document', async () => {
    const { app } = monter();
    await allerA('#/profil');
    (app.querySelector('[aria-label="Thème"] [data-valeur="sombre"]') as HTMLButtonElement).click();
    expect(document.documentElement.dataset.theme).toBe('sombre');
  });
});

describe('utilitaires d’interface', () => {
  it('lit les routes', () => {
    const r = lireRoute('#/serie?mode=theme&theme=droits');
    expect(r.chemin).toBe('serie');
    expect(r.params.get('theme')).toBe('droits');
    expect(lireRoute('').chemin).toBe('accueil');
  });
  it('formate le chronomètre', () => {
    expect(formaterDuree(45 * 60_000)).toBe('45:00');
    expect(formaterDuree(61_500)).toBe('01:02');
    expect(formaterDuree(-5)).toBe('00:00');
  });
  it('le texte riche n’interprète pas le HTML', () => {
    const morceaux = texteRiche('<img src=x> **gras**');
    expect(morceaux[0]).toBe('<img src=x> ');
    expect((morceaux[1] as HTMLElement).tagName).toBe('STRONG');
  });
  it('compte la série de jours consécutifs', () => {
    expect(serieJours(['2026-11-26', '2026-11-27', '2026-11-28'], T)).toBe(3);
    expect(serieJours(['2026-11-26', '2026-11-27'], T)).toBe(2);
    expect(serieJours(['2026-11-25'], T)).toBe(0);
  });
});

describe('typographie', () => {
  it('insère une espace insécable avant la ponctuation haute', async () => {
    const { typo } = await import('../src/ui/components/carteQuestion');
    expect(typo('Qui est Marianne ?')).toBe('Qui est Marianne ?');
    expect(typo('« Liberté »')).toBe('« Liberté »');
  });
});
