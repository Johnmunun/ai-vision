# AI-Vision

Application web d'analyse corporelle et d'essayage virtuel, inspirée d'une interface type « Terminator ».

## Fonctionnalités

### Mode Scan Corporel
- Accès caméra frontale en temps réel
- Détection de pose via **MediaPipe Pose Landmarker**
- Calibration par la taille réelle de l'utilisateur (cm)
- Estimation des mensurations : épaules, poitrine, taille, hanches, entrejambe, bras
- Overlay HUD avec squelette animé, lignes de mesure et effet scan
- Profil sauvegardé localement (localStorage)

### Mode Scan Vêtement
- Caméra arrière pour scanner des vêtements en magasin ou sur une personne
- Deux cibles : **mur/portant** (détection couleur) ou **personne** (pose + zone vêtement)
- Comparaison automatique avec votre profil morphologique
- Verdict : parfait / bon / serré / large / incompatible

## Démarrage

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) — **HTTPS ou localhost requis** pour l'accès caméra.

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Framework | Next.js 16 + React 19 + TypeScript |
| Style | Tailwind CSS 4 |
| Pose IA | MediaPipe Tasks Vision (WASM, GPU) |
| Stockage | localStorage |

## Architecture

```
src/
├── app/              # Pages Next.js
├── components/
│   ├── scan/         # BodyScanMode, ClothingScanMode, VisionCanvas
│   └── ui/           # HUD, ModeSelector
├── hooks/            # useCamera, usePoseDetection
├── lib/
│   ├── measurements.ts      # Calcul mensurations depuis landmarks
│   ├── fit-analysis.ts      # Comparaison vêtement ↔ corps
│   ├── garment-detection.ts # Détection vêtement (pose + statique)
│   └── storage.ts           # Persistance profil
└── types/            # Types TypeScript
```

## Limitations actuelles (MVP)

- Les mensurations sont des **estimations** basées sur la pose 2D + calibration taille ; la précision dépend de la posture, de l'éclairage et de la distance.
- La détection de vêtements sur mur utilise une heuristique couleur (pas encore de modèle YOLO/SAM dédié).
- Pas de backend : tout tourne dans le navigateur.
- Nécessite un navigateur moderne (Chrome, Edge, Safari récent).

## Pistes d'amélioration

1. **Depth / LiDAR** (iPhone Pro) pour mensurations 3D plus précises
2. **Modèle de segmentation vêtement** (SAM, Fashionpedia) pour détection boutique
3. **Base de données tailles** (S/M/L par marque) pour recommandations catalogue
4. **Backend** pour synchroniser le profil multi-appareils
5. **Réalité augmentée** : superposition virtuelle du vêtement sur le corps

## Licence

MIT
