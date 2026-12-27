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

- L'appareil de l'hôte fait tourner la table: s'il quitte ou met l'app en arrière-plan, la partie s'arrête pour tous.
- Les appareils se connectent directement (WebRTC). Ils voient donc l'adresse IP des autres: joue avec des gens que tu connais.
- Le service public gratuit de [PeerJS](https://peerjs.com) sert à trouver la table avec le code. Certains réseaux (école, travail) peuvent bloquer la connexion.

## Modifier

Dans `www/`: `index.html` (interface et solo), `logic.js` (règles), `table.js` (table à plusieurs), `online.js` (connexion). Ouvre `index.html` dans un navigateur pour l'essayer.

Chaque push sur `main` recompile toutes les versions avec GitHub Actions. Pour créer une nouvelle Release, augmente `version` dans `package.json` (et lance `npm install` pour mettre à jour `package-lock.json`).

En local (Node 22, puis Android Studio ou Xcode):

    npm install
    npx cap sync
    npx cap open android   # ou ios

Version PC (Electron), dans `desktop/`:

    cd desktop
    npm install
    npm start              # ou npm run win / npm run linux

Au clavier: T tirer, R rester, D doubler, S séparer, C conseil, Entrée distribuer, F11 plein écran.

## Signature Android

`android/app/debug.keystore` est une clé de test au mot de passe connu. Elle permet d'installer les mises à jour par-dessus l'ancienne version, mais ne convient pas au Play Store. Remplace-la avant toute publication.
