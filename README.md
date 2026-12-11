# HEvent Mobile

Application mobile (React Native / Expo) de HEvent. Elle utilise l'API `HEvent-api`.

## Dépôts

| Partie | Lien |
|---|---|
| Application mobile | https://github.com/DevFeeth/HEvent-Mobile |
| API REST + base de données | https://github.com/DevFeeth/HEvent-api |

## Ce qu'il faut avoir

- **Node.js 24**
- **Docker Desktop**, pour lancer l'API
- **Android Studio** avec un émulateur Android, **ou** un téléphone Android avec **Expo Go** (SDK 58) sur le même Wi-Fi que le PC

## 1. Lancer l'API

L'application ne marche pas sans l'API. Dans le dossier `HEvent-api` (voir son README), avec son fichier `.env` (fourni avec la remise : les mots de passe des comptes de test dépendent de son `PEPPER`) :

```bash
docker compose up --build
```

L'API doit répondre sur http://localhost:3001/api/v1/health.

## 2. Lancer l'application

Dans ce dossier :

```bash
npm install
npx expo start
```

- **Émulateur** : démarrer l'émulateur dans Android Studio, puis appuyer sur `a` dans le terminal d'Expo.
- **Téléphone** : scanner le QR code affiché avec Expo Go.

Le fichier `.env` est facultatif (copier `.env.example` en `.env`) :
- `EXPO_PUBLIC_API_HOST` : laissé vide, l'adresse de l'API est trouvée toute seule (`10.0.2.2` sur l'émulateur, l'IP du PC sur un téléphone) ;
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` : sans clé, les distances sont calculées à vol d'oiseau au lieu d'en voiture.

## 3. Se connecter

Avec les comptes de [login.txt](login.txt), mot de passe `password` : `user@mail.com` (utilisateur), `orga@mail.com` (organisateur), `admin@mail.com` (administrateur).

## Si ça ne marche pas

- Après un changement de réseau ou d'adresse IP : `npx expo start --clear`.
- Si le téléphone n'atteint pas l'API : autoriser le port **3001** dans le pare-feu Windows.
