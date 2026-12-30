# Blackjack

Un blackjack dans une rave de yōkai: un renard DJ distribue, les cartes sont des estampes fluo, et la musique gagne une couche à chaque victoire. La table, les cartes et les jetons sont en 3D. L'ancien style casino et la table en 2D restent dans les réglages.

Jeu de blackjack en français contre le croupier, avec des jetons fictifs. Le solo fonctionne hors ligne, et le mode en ligne réunit jusqu'à 5 joueurs à la même table.

Tirer, rester, doubler, séparer (jusqu'à 4 mains), assurance, conseils de stratégie de base et statistiques. Sabot de 6 paquets, blackjack payé 3 pour 2, le croupier reste sur tous les 17.

## Installer

Les fichiers sont dans les [Releases](../../releases).

- **Windows**: `Blackjack-Windows-Installateur.exe`, ou `Blackjack-Windows-Portable.exe` pour jouer sans installer. L'app n'est pas signée: si SmartScreen s'affiche, choisis « Informations complémentaires », puis « Exécuter quand même ».
- **Linux**: `Blackjack-Linux.AppImage`. Rends-le exécutable (`chmod +x`), puis ouvre-le.
- **Android**: télécharge `Blackjack.apk`, ouvre-le et autorise l'installation depuis cette source.
- **iPhone**: `Blackjack-non-signe.ipa` n'est pas signé. Installe-le avec AltStore ou Sideloadly, qui le signent avec ton identifiant Apple. Avec un compte gratuit, il faut le renouveler tous les 7 jours.

Le jeu signale les nouvelles versions et les installe lui-même sur Android, sur Windows (version installée) et sur Linux (AppImage). Il vérifie l'empreinte SHA-256 du fichier publié ici. Sur iPhone et avec la version portable, il ouvre la page de téléchargement.

## Jouer en ligne

Touche **Jouer en ligne**, crée une table et envoie le code à tes amis. Android, iPhone, Windows et Linux jouent ensemble.

- **Inviter** affiche un code QR; **Scanner un code** le lit.
- Partie libre, tournoi de 10 manches avec classement, ou duel à deux. Chacun choisit son masque de yōkai.
- Quatre niveaux de mise: 5, 25, 100 ou 500 au minimum.
- En partie libre, chacun joue avec les jetons de son solo. Chaque appareil annonce les siens: c'est fait pour jouer entre amis, pas contre des tricheurs. Tournois et duels: jetons à part.
- À sec: un prêt de Bakeneko ou les jetons gratuits, sans quitter la table.
- Table pleine ou tournoi commencé: on regarde la partie, puis on prend une place quand elle se libère.
- Sur une grosse mise, toute la table voit le croupier retourner ses cartes une à une.
- Si l'hôte part, un invité reprend la table et la manche continue. Les places sont gardées 2 minutes.
- Les appareils se connectent directement (WebRTC). Ils voient donc l'adresse IP des autres: joue avec des gens que tu connais.
- Le service public gratuit de [PeerJS](https://peerjs.com) sert à trouver la table avec le code. Certains réseaux (école, travail) peuvent bloquer la connexion.

## Solo

Au menu de départ: entraîneur de stratégie, comptage Hi-Lo, défis quotidiens, jetons gratuits (roue, bonus, tirelire), salle de jeux (machine à sous, carte à gratter, plus ou moins) et boutique d'habillages pour les cartes, le croupier, la table et les jetons.

Quatre tables, de 5 à 50 000 jetons, avec leurs propres règles (`node tests/avantage.js` mesure l'avantage de la maison). Le croupier mélange, te fait couper, brûle la première carte, paie et ramasse les mises, et parle. On peut toucher le tapis pour tirer et glisser pour rester.

**Aventure**: une carrière de dix duels aux règles spéciales, un défi du jour avec les mêmes cartes pour tous et un code pour comparer, et la Nuit des pouvoirs. Deux mises spéciales en solo: Paire et 21+3. Le profil réunit niveaux, 38 succès, skins exclusifs et historique des jetons.

Un jackpot progressif et une fièvre qui augmente les gains pendant une série.

Plus de jetons? Une main de la rédemption, sans risque, ou un prêt remboursé par le quart de chaque gain.

Tous les jetons sont fictifs. Il n'y a rien à acheter et rien à gagner en argent.

## Langues

Français et anglais, dans les réglages. Le français est la langue source; les traductions sont dans `www/i18n.js`. Un test échoue si un texte n'est pas traduit.

## Modifier

Dans `www/`: `index.html` (interface et solo), `logic.js` (règles et numéro de version), `extras.js` (défis, boutique, comptage), `sound.js` et `samples.js` (sons), `art.js` (dessins des cartes et du croupier), `croupier.js` (ses gestes), `free.js` (jetons gratuits), `arcade.js` (salle de jeux), `stage.js` (jetons, sabot, gestes, effets), `voices.js` (voix et ambiance), `yokai.js` (dessins de la rave), `clans.js` (les douze figures), `anim.js` (grands moments et transitions), `music.js` (musique jouée en direct), `transfer.js` (transfert de sauvegarde), `modes.js` (aventure), `progress.js` (niveaux, succès, profil), `pret.js` (prêt et rédemption), `fievre.js` (fièvre et jackpot), `maj.js` (mise à jour), `spotify.js` (musique Spotify en arrière-plan), `mamusique.js` (fichiers audio du joueur, gardés sur son appareil), `repliques.js` (répliques de chaque croupier), `table.js` (table à plusieurs), `online.js` (connexion). `ui.js` et `ui.css` (icônes et interface), `voix/` (voix des croupiers). La table 3D (Three.js et Rapier) est dans `src3d/`: `npm install && npm run build` l'assemble dans `www/lib/table3d.js`; sans ce fichier, le jeu reste en 2D. Ouvre `index.html` dans un navigateur pour l'essayer.

Chaque push sur `main` recompile toutes les versions avec GitHub Actions. Pour créer une nouvelle Release, change le numéro au même moment dans `www/logic.js`, `package.json` et `desktop/package.json` (avec `npm version X.Y.Z --no-git-tag-version` dans les deux dossiers); un test vérifie qu'ils concordent. Mets aussi à jour `NOTES.md`, le texte de la Release.

En local (Node 22, puis Android Studio ou Xcode):

    npm install
    npm run build
    npx cap sync
    npx cap open android   # ou ios

Version PC (Electron), dans `desktop/`:

    npm install && npm run build
    cd desktop
    npm install
    npm start              # ou npm run win / npm run linux

Au clavier: T tirer, R rester, D doubler, S séparer, C conseil, Entrée distribuer, 1 à 9 poser un jeton, Retour arrière en reprendre un, flèches pour les boutons, F11 plein écran. À la manette: A tirer, B rester, X doubler, Y séparer.

Sur PC, la machine à sous et la roulette de la salle se jouent en cliquant dessus. Après un blackjack ou un gros gain, « Revoir le coup » rejoue la manche au ralenti et peut en faire une vidéo (`www/revoir.js`).

## Crédits

Voix des dix croupiers générées avec [ElevenLabs](https://elevenlabs.io) (`www/voix/`, un fichier par croupier et par langue). Ambiance de casino montée à partir de voix [Piper](https://github.com/OHF-Voice/piper1-gpl): données UPMC Pierre et Jessica (CC BY-SA 4.0; `voices.js` suit la même licence), Joe (CC0) et LJSpeech (domaine public).

Sons de cartes et de jetons: [Kenney](https://kenney.nl), CC0, par le paquet `game-sound-effects`. Polices Figtree, Yeseva One, Dela Gothic One et Zen Kaku Gothic New, licence OFL. Bibliothèques dans `www/lib/`: Three.js (MIT) et Rapier (Apache 2.0) pour la 3D.

## Signature Android

La clé n'est pas dans le dépôt: elle vient du secret `ANDROID_KEYSTORE` (fichier PKCS12 en base64, alias et mot de passe `blackjack`). Garde-en une copie: sans la même clé, les mises à jour ne s'installent plus par-dessus l'ancienne version.

Les versions 1.3.0 et antérieures utilisaient une clé de test. Il faut les désinstaller une fois avant d'installer la 1.3.1.
