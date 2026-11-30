import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Applis iOS et Android (Capacitor) : elles embarquent le build « natif » de l'appli (npm run natif).
 * L'identifiant d'application est définitif une fois publié sur les stores : à valider avant la première soumission.
 */
const config: CapacitorConfig = {
  appId: 'com.yankamkevin.laurier',
  appName: 'Laurier',
  webDir: 'dist-natif',
  backgroundColor: '#f6f1e6',
  android: { allowMixedContent: false },
  ios: { contentInset: 'never', scheme: 'Laurier' },
};

export default config;
