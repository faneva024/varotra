# Varotra — Location et Vente de Produits

Application mobile : **Ionic Vue + TypeScript + Capacitor**, avec **Firebase** (Authentication, Firestore, plus tard Storage et notifications).

Ce README décrit, étape par étape, tout ce qui a été fait **de la création du projet Firebase jusqu'au login par email / mot de passe**.

- Projet Firebase : `varotra-82c1f`
- Dossier local : `D:\FANEVA\S5\Dev\varotra`
- Rôles : `client` (par défaut) et `admin` (attribué à la main)

---

## 0. Prérequis

| Outil | Vérification | Remarque |
|---|---|---|
| Node.js + npm | `node -v` puis `npm -v` | Version récente (24 utilisée ici) |
| Compte Google | — | Sert à se connecter à la console Firebase |
| Éditeur de code | — | VS Code recommandé (`code .` ouvre le dossier courant) |

Toutes les commandes se tapent dans **PowerShell**. Les fichiers se créent et se modifient dans **VS Code**.

---

## 1. Créer le projet Firebase

1. Aller sur <https://console.firebase.google.com> et se connecter avec le compte Google.
2. Cliquer sur **Ajouter un projet** (ou *Créer un projet*).
3. Donner un nom : `Varotra`. Firebase en déduit l'identifiant du projet (ici `varotra-82c1f`). **Cet identifiant ne se change plus.**
4. Google Analytics est facultatif. On ne l'utilisera pas dans l'application (voir l'étape 8).
5. Valider avec **Créer le projet**, puis **Continuer**.

---

## 2. Activer Authentication, Firestore et Storage

### 2.1 Authentication (email + mot de passe)

1. Menu de gauche **Créer** (ou *Build*), puis **Authentication**, puis **Commencer**.
2. Onglet **Méthode de connexion**, puis **E-mail/Mot de passe**.
3. Activer le premier interrupteur (**E-mail/Mot de passe**). Laisser désactivé « Lien dans l'e-mail ».
4. **Enregistrer**.

### 2.2 Firestore

1. Menu **Créer**, puis **Firestore Database**, puis **Créer une base de données**.
2. Édition **Standard**.
3. Emplacement : région européenne (ici `eur3`). **L'emplacement ne peut plus être modifié ensuite.**
4. Mode : **Démarrer en mode production** (tout est refusé tant que les règles de l'étape 9 ne sont pas déployées).
5. **Créer**.

### 2.3 Storage (images) — en attente d'une décision

Depuis septembre 2024, Cloud Storage for Firebase demande le **plan Blaze** (paiement à l'usage, avec un usage gratuit inclus). Le plan Blaze demande une carte bancaire. Les Cloud Functions, nécessaires aux notifications automatiques, exigent aussi Blaze.

Deux options :

| | Avec Blaze | Sans carte (Spark) |
|---|---|---|
| Images | Storage | Images compressées dans Firestore (limite d'1 Mo par document) |
| Notifications | Automatiques (Cloud Functions) | Envoyées depuis l'application, moins sûres |

**Décision à prendre avant l'étape « produits et images ».** Storage n'est pas activé pour le moment.

---

## 3. Ajouter l'application Web dans Firebase

L'application tourne dans une WebView (Vue + Capacitor), donc elle utilise le SDK JavaScript Web.

1. Console Firebase, engrenage à côté de « Vue d'ensemble du projet », puis **Paramètres du projet**.
2. Onglet **Général**, section **Vos applications**, puis **Ajouter une application**, icône **Web** (`</>`).
3. Surnom : `varotra-web`. **Ne pas cocher** Firebase Hosting.
4. **Enregistrer l'application**.
5. Garder le bloc `firebaseConfig` affiché (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`). On le retrouve plus tard au même endroit.

> La clé API Firebase est un identifiant, pas un mot de passe. Ce sont les **règles de sécurité Firestore** (étape 9) qui protègent les données.

---

## 4. Installer l'outil Ionic

```powershell
npm install -g ionic
ionic --version
```

La seconde commande doit afficher une version (ici `7.2.1`).

Si PowerShell refuse d'exécuter `ionic.ps1` (scripts désactivés) :

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Répondre `O`, puis relancer `ionic --version`.

> `npm create ionic@latest` ne fonctionne pas tant que l'outil Ionic n'est pas installé : il répond « Please run: npm install -g ionic ».

---

## 5. Créer le projet Ionic Vue

Se placer dans le dossier parent, puis créer le projet :

```powershell
cd D:\FANEVA\S5\Dev
ionic start varotra blank --type=vue --capacitor
```

- `varotra` : nom du dossier créé.
- `blank` : page vide.
- `--type=vue` : starter Vue (déjà en TypeScript).
- `--capacitor` : ajoute Capacitor, nécessaire pour générer l'application Android.

**Le dossier `varotra` ne doit pas exister avant la commande.** Sous Windows, `Varotra` et `varotra` sont le même dossier. S'il existe déjà (par exemple créé par un `npm install` lancé dans un dossier vide), supprimer-le avant :

```powershell
Remove-Item -Recurse -Force Varotra
```

Puis installer Firebase et vérifier que le projet démarre :

```powershell
cd varotra
npm install firebase
ionic serve
```

Une page Ionic vide s'ouvre sur `http://localhost:8100`. L'avertissement Vite sur `__dirname` peut être ignoré. Arrêter le serveur avec `Ctrl+C`.

---

## 6. Fichier `.env` (configuration Firebase)

Créer `.env` à la **racine du projet** (à côté de `package.json`), avec les valeurs du `firebaseConfig` de l'étape 3 :

```
VITE_FIREBASE_API_KEY=<apiKey>
VITE_FIREBASE_AUTH_DOMAIN=varotra-82c1f.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=varotra-82c1f
VITE_FIREBASE_STORAGE_BUCKET=<storageBucket>
VITE_FIREBASE_MESSAGING_SENDER_ID=<messagingSenderId>
VITE_FIREBASE_APP_ID=<appId>
```

Vérifier que `.gitignore` contient une ligne `.env`, sinon l'ajouter.

> Vite ne lit `.env` qu'au démarrage : après toute modification, arrêter (`Ctrl+C`) puis relancer `ionic serve`.

---

## 7. Fichier `src/firebase.ts`

```ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
```

---

## 8. Vérifier la connexion à Firebase

Test temporaire : ajouter dans `src/main.ts`, sous les autres `import` :

```ts
import { auth } from './firebase';
console.log('Firebase prêt, projet :', auth.app.options.projectId);
```

Relancer `ionic serve` (dans `D:\FANEVA\S5\Dev\varotra`), ouvrir la console du navigateur (`F12`, onglet **Console**). Résultat attendu :

```
Firebase prêt, projet : varotra-82c1f
```

Si `undefined` s'affiche, le `.env` n'est pas lu : vérifier son nom exact (sans `.txt`) et son emplacement. **Supprimer ensuite ces deux lignes de `main.ts`.**

> On n'utilise pas `getAnalytics` (proposé dans l'exemple de Firebase) : Analytics Web ne fonctionne pas dans une WebView Capacitor.

---

## 9. Règles de sécurité Firestore et déploiement

### 9.1 Fichier `firestore.rules` (à la racine)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function connecte() {
      return request.auth != null;
    }
    function estAdmin() {
      return connecte() &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    match /users/{uid} {
      allow read: if connecte() && (request.auth.uid == uid || estAdmin());
      // On ne peut créer que son propre profil, avec le rôle "client"
      allow create: if connecte() && request.auth.uid == uid
                    && request.resource.data.role == 'client';
      // On peut modifier son profil, mais jamais son rôle
      allow update: if connecte() && request.auth.uid == uid
                    && request.resource.data.role == resource.data.role;
    }

    match /produits/{id} {
      allow read: if connecte();
      allow write: if estAdmin();
    }
  }
}
```

### 9.2 Fichier `firebase.json` (à la racine)

```json
{
  "firestore": { "rules": "firestore.rules" }
}
```

### 9.3 Script dans `package.json`

Dans la section `"scripts"` (sans oublier la virgule sur la ligne précédente) :

```json
"deploy:rules": "firebase deploy --only firestore:rules --project varotra-82c1f"
```

### 9.4 Déploiement

```powershell
npm install -g firebase-tools
firebase login
npm run deploy:rules
```

Résultat attendu : `released rules firestore.rules to cloud.firestore` puis `Deploy complete!`.

**Si l'erreur `Failed to make request to https://firebaserules.googleapis.com/...` apparaît** : c'est un délai dépassé réseau (les réponses de Google mettaient 8 à 12 secondes). Relancer la commande, ou utiliser `firebase deploy --only firestore:rules --project varotra-82c1f --debug` pour voir le détail.

**Solution manuelle** : console Firebase, **Firestore Database**, onglet **Règles**, coller le contenu de `firestore.rules`, puis **Publier**.

---

for ($i = 1; $i -le 5; $i++) {
  Write-Host "Tentative $i / 5"
  npm run deploy:rules
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 5
}


<!-- Creer un user avec role admin -->
Méthode (à répéter pour chaque nouvel admin)
- Créer le compte. Dans l'application, la personne clique sur Créer un compte et s'inscrit. Elle est client par défaut.
¨https://console.firebase.google.com/project/varotra-82c1f/overview.¨
- Se connecter une première fois avec ce compte, pour que son profil existe dans Firestore.
- Console Firebase, Firestore Database, onglet Données, collection users.
- Ouvre le document de cette personne. Son identifiant est son UID. Pour le retrouver : Authentication, onglet Utilisateurs, colonne UID de la bonne adresse email. Tu peux aussi reconnaître le document au champ email.
- Clique sur le crayon à côté du champ role, remplace client par admin, puis Mettre à jour. Écris exactement admin, en minuscules et sans espace.
- La personne recharge la page ou se déconnecte puis se reconnecte. Le rôle est lu au démarrage de l'application, donc le changement n'est pas immédiat sans cela. Le bouton + et les boutons Modifier et Supprimer apparaissent.

## Lancer le projet: 
`ionic serve`

http://localhost:8100


<!-- notification -->
npm install @capacitor/local-notifications

## Créer le projet Android (PowerShell, dossier varotra) :
npm install @capacitor/android
npm run build
npx cap add android

## Récupérer l'empreinte SHA-1 (celle de ta clé de débogage) :
cd android
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
.\gradlew.bat signingReport


## Déclarer l'application Android dans Firebase :

Console Firebase, engrenage, Paramètres du projet, section Vos applications, Ajouter une application, icône Android.
Nom du package : exactement mg.itu.varotra.
Enregistre, puis dans Paramètres du projet, sous cette application Android, clique sur Ajouter une empreinte et colle ton SHA-1.
Télécharge google-services.json après avoir ajouté le SHA-1 (sinon le fichier ne contient pas la configuration Google) et place-le dans varotra\android\app\.

3.4 Activer Google dans le plugin Android. Ouvre android\variables.gradle et ajoute cette ligne dans le bloc ext { ... } :

rgcfaIncludeGoogle = true

C'est la variable indiquée par la documentation du plugin pour inclure la connexion Google. Si le plugin recommande autre chose dans sa version actuelle, la documentation de @capacitor-firebase/authentication (section Google) fait foi.

3.5 Synchroniser et construire l'APK (depuis le dossier varotra) :

powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug

L'APK se trouve dans android\app\build\outputs\apk\debug\app-debug.apk, et tu l'installes comme celui de Gargote.

Important : l'empreinte SHA-1 de débogage est liée à ton PC. Si tu compiles l'APK sur un autre ordinateur, ou plus tard une version finale signée, il faudra ajouter la nouvelle empreinte dans Firebase.

À savoir avant de tester sur le téléphone
Pour les commandes et les notifications, l'application utilise Firestore directement : contrairement à Gargote, tu n'as pas de serveur local à lancer ni d'adresse IP à configurer. Le téléphone a seulement besoin d'internet.
Les notifications Android locales demandent l'autorisation de notification au premier lancement (Android 13 et plus).