import { Capacitor } from '@capacitor/core';
import type { Boutique } from './boutique';
import { CONFIG } from './config';
import { boutiqueStore, type ApiAchats } from './store';
import { boutiqueWeb } from './web';

export function estNatif(): boolean {
  return Capacitor.isNativePlatform();
}

/** Boutique adaptée à la plateforme : achat intégré dans les applis, Stripe sur le web. */
export function creerBoutique(): Boutique {
  const p = Capacitor.getPlatform();
  if (p === 'ios' || p === 'android') {
    return boutiqueStore(CONFIG, p, async () => (await import('@revenuecat/purchases-capacitor')).Purchases as unknown as ApiAchats);
  }
  return boutiqueWeb(CONFIG, (url) => window.location.assign(url), window.location);
}
