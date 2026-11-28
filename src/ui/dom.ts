/** Mini-fabrique DOM typée : pas de framework, pas de innerHTML pour le contenu utilisateur. */
type Enfant = Node | string | number | false | null | undefined | Enfant[];
type Attrs = Record<string, string | number | boolean | EventListener | null | undefined> & {
  class?: string;
  style?: string;
};

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...enfants: Enfant[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  ajouter(el, enfants);
  return el;
}

function ajouter(parent: Node, enfants: Enfant[]): void {
  for (const e of enfants) {
    if (e === null || e === undefined || e === false) continue;
    if (Array.isArray(e)) ajouter(parent, e);
    else parent.appendChild(typeof e === 'object' ? e : document.createTextNode(String(e)));
  }
}

/** Crée un élément SVG depuis une chaîne de confiance (icônes internes uniquement). */
export function svg(markup: string, classe = ''): SVGSVGElement {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  const el = tpl.content.firstElementChild as SVGSVGElement;
  if (classe) el.setAttribute('class', classe);
  el.setAttribute('aria-hidden', 'true');
  return el;
}

export function vider(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function pourcentage(x: number): string {
  return `${Math.round(Math.max(0, Math.min(1, x)) * 100)} %`;
}

export function jauge(valeur: number, libelle: string): HTMLElement {
  const v = Math.round(Math.max(0, Math.min(1, valeur)) * 100);
  return h('div', { class: 'jauge', role: 'progressbar', 'aria-valuenow': v, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': libelle },
    h('i', { style: `width:${v}%` }));
}

export function toast(message: string, dureeMs = 2600): void {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, message);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), dureeMs);
}

/** Boîte de dialogue de confirmation accessible ; résout true si confirmé. */
export function confirmer(titre: string, texte: string, ok: string, annuler = 'Annuler'): Promise<boolean> {
  return new Promise((resolve) => {
    const fermer = (v: boolean) => { fond.remove(); document.removeEventListener('keydown', clavier); resolve(v); };
    const clavier = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer(false); };
    const btnOk = h('button', { class: 'btn btn-primaire', onclick: () => fermer(true) }, ok);
    const fond = h('div', { class: 'dialogue', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dlg-titre', onclick: (e: Event) => { if (e.target === fond) fermer(false); } },
      h('div', { class: 'carte pile' },
        h('h2', { id: 'dlg-titre' }, titre),
        h('p', { class: 'sous' }, texte),
        h('div', { class: 'rangee', style: 'justify-content:flex-end;margin-top:8px' },
          h('button', { class: 'btn btn-fantome', onclick: () => fermer(false) }, annuler), btnOk)));
    document.body.appendChild(fond);
    document.addEventListener('keydown', clavier);
    btnOk.focus();
  });
}
