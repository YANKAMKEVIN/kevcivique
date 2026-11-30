/**
 * Outils de licence (à lancer sur le poste de Kevin, jamais en CI) :
 *   npm run licence -- cles               → génère la paire de clés (une seule fois)
 *   npm run licence -- signer <référence> → émet un code Premium à la main (support, cadeau, presse)
 * La clé privée est lue dans la variable d'environnement LICENCE_CLE_PRIVEE pour « signer ».
 */
import { getPublicKeyAsync, utils } from '@noble/ed25519';
import { emettreJeton, octetsVersHex } from '../src/core/licence';

const [commande, reference] = process.argv.slice(2);

if (commande === 'cles') {
  const prive = utils.randomSecretKey();
  const publique = await getPublicKeyAsync(prive);
  console.log(`
Clé PUBLIQUE (à mettre dans la variable GitHub VITE_LICENCE_CLE_PUBLIQUE, elle peut être publique) :
  ${octetsVersHex(publique)}

Clé PRIVÉE (à garder secrète : gestionnaire de mots de passe + secret Cloudflare LICENCE_CLE_PRIVEE) :
  ${octetsVersHex(prive)}

Ne la collez jamais dans le code, un ticket ou une discussion. Si elle fuit, régénérez une paire :
les anciens codes deviendront invalides.`);
} else if (commande === 'signer' && reference) {
  const cle = process.env.LICENCE_CLE_PRIVEE ?? '';
  if (!/^[0-9a-fA-F]{64}$/.test(cle)) {
    console.error('Définissez LICENCE_CLE_PRIVEE (64 caractères hexadécimaux) avant de signer.');
    process.exit(1);
  }
  const jeton = await emettreJeton({ p: 'premium', i: `manuel:${reference}`, d: Date.now() }, cle);
  const site = (process.env.VITE_SITE ?? 'https://yankamkevin.github.io/kevcivique').replace(/\/+$/, '');
  console.log(`Code : ${jeton}\nLien d'activation : ${site}/app/#/activer?licence=${jeton}`);
} else {
  console.log('Usage : npm run licence -- cles | signer <référence>');
  process.exit(1);
}
