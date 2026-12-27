# Blackjack

Jeu de blackjack en français contre le croupier, avec des jetons fictifs. Fonctionne hors ligne.

Tirer, rester, doubler, séparer (jusqu'à 4 mains), assurance, conseils de stratégie de base et statistiques. Sabot de 6 paquets, blackjack payé 3 pour 2, le croupier reste sur tous les 17.

## Installer

Les fichiers sont dans les [Releases](../../releases).

- **Windows**: `Blackjack-Windows-Installateur.exe`, ou `Blackjack-Windows-Portable.exe` pour jouer sans installer. L'app n'est pas signée: si SmartScreen s'affiche, choisis « Informations complémentaires », puis « Exécuter quand même ».
- **Linux**: `Blackjack-Linux.AppImage`. Rends-le exécutable (`chmod +x`), puis ouvre-le.
- **Android**: télécharge `Blackjack.apk`, ouvre-le et autorise l'installation depuis cette source.
- **iPhone**: `Blackjack-non-signe.ipa` n'est pas signé. Installe-le avec AltStore ou Sideloadly, qui le signent avec ton identifiant Apple. Avec un compte gratuit, il faut le renouveler tous les 7 jours.

## Modifier

Tout le jeu est dans `www/index.html`. Ouvre ce fichier dans un navigateur pour l'essayer.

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
