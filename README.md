# Blackjack

Jeu de blackjack en français contre le croupier, avec des jetons fictifs. Le solo fonctionne hors ligne, et le mode en ligne réunit jusqu'à 5 joueurs à la même table.

Tirer, rester, doubler, séparer (jusqu'à 4 mains), assurance, conseils de stratégie de base et statistiques. Sabot de 6 paquets, blackjack payé 3 pour 2, le croupier reste sur tous les 17.

## Installer

Les fichiers sont dans les [Releases](../../releases).

- **Windows**: `Blackjack-Windows-Installateur.exe`, ou `Blackjack-Windows-Portable.exe` pour jouer sans installer. L'app n'est pas signée: si SmartScreen s'affiche, choisis « Informations complémentaires », puis « Exécuter quand même ».
- **Linux**: `Blackjack-Linux.AppImage`. Rends-le exécutable (`chmod +x`), puis ouvre-le.
- **Android**: télécharge `Blackjack.apk`, ouvre-le et autorise l'installation depuis cette source.
- **iPhone**: `Blackjack-non-signe.ipa` n'est pas signé. Installe-le avec AltStore ou Sideloadly, qui le signent avec ton identifiant Apple. Avec un compte gratuit, il faut le renouveler tous les 7 jours.

## Jouer en ligne

Touche **En ligne**, crée une table et envoie le code à tes amis. Android, iPhone, Windows et Linux jouent ensemble.

- **Inviter** affiche un code QR; **Scanner un code** le lit.
- Partie libre, ou tournoi de 10 manches avec classement.
- Si l'hôte part, un invité reprend la table et la manche continue. Les places sont gardées 2 minutes.
- Les appareils se connectent directement (WebRTC). Ils voient donc l'adresse IP des autres: joue avec des gens que tu connais.
- Le service public gratuit de [PeerJS](https://peerjs.com) sert à trouver la table avec le code. Certains réseaux (école, travail) peuvent bloquer la connexion.

## Solo

Entraîneur de stratégie, exercice de comptage Hi-Lo, défis quotidiens, dos de cartes et tapis à débloquer: tout est dans **Menu**.

## Modifier

Dans `www/`: `index.html` (interface et solo), `logic.js` (règles et numéro de version), `extras.js` (défis, boutique, comptage), `sound.js` et `samples.js` (sons), `art.js` (dessins des cartes et du croupier), `croupier.js` (ses gestes), `table.js` (table à plusieurs), `online.js` (connexion). Ouvre `index.html` dans un navigateur pour l'essayer.

Chaque push sur `main` recompile toutes les versions avec GitHub Actions. Pour créer une nouvelle Release, change le numéro au même moment dans `www/logic.js`, `package.json` et `desktop/package.json` (avec `npm version X.Y.Z --no-git-tag-version` dans les deux dossiers); un test vérifie qu'ils concordent.

En local (Node 22, puis Android Studio ou Xcode):

    npm install
    npx cap sync
    npx cap open android   # ou ios

Version PC (Electron), dans `desktop/`:

    cd desktop
    npm install
    npm start              # ou npm run win / npm run linux

Au clavier: T tirer, R rester, D doubler, S séparer, C conseil, Entrée distribuer, F11 plein écran.

## Crédits

Sons de cartes et de jetons: [Kenney](https://kenney.nl), CC0, par le paquet `game-sound-effects`. Polices Figtree et Yeseva One, licence OFL. Bibliothèques dans `www/lib/`.

## Signature Android

La clé n'est pas dans le dépôt: elle vient du secret `ANDROID_KEYSTORE` (fichier PKCS12 en base64, alias et mot de passe `blackjack`). Garde-en une copie: sans la même clé, les mises à jour ne s'installent plus par-dessus l'ancienne version.

Les versions 1.3.0 et antérieures utilisaient une clé de test. Il faut les désinstaller une fois avant d'installer la 1.3.1.
