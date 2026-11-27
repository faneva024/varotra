import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { auth, db } from '@/firebase';
import { role, inscriptionEnCours } from '@/services/session';

export async function inscription(nom: string, email: string, motDePasse: string) {
  inscriptionEnCours.value = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, motDePasse);
    await updateProfile(cred.user, { displayName: nom });
    // Tout nouveau compte est un "client". Un admin se crée à la main.
    await setDoc(doc(db, 'users', cred.user.uid), {
      nom: nom,
      email: email,
      role: 'client',
      creeLe: serverTimestamp(),
    });
    role.value = 'client';
  } finally {
    inscriptionEnCours.value = false;
  }
}

export async function connexion(email: string, motDePasse: string) {
  await signInWithEmailAndPassword(auth, email, motDePasse);
}

// Connexion avec Google.
// - Dans le navigateur (ionic serve) : fenêtre Google (popup).
// - Sur Android : sélecteur de compte natif, puis on donne le jeton à Firebase.
// Le profil users/{uid} (rôle "client") est créé automatiquement par session.ts s'il n'existe pas.
export async function connexionGoogle() {
  if (Capacitor.isNativePlatform()) {
    const resultat = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
    const idToken = resultat.credential ? resultat.credential.idToken : null;
    if (!idToken) {
      throw new Error("Google n'a pas renvoyé de jeton de connexion.");
    }
    const credential = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(auth, credential);
  } else {
    const fournisseur = new GoogleAuthProvider();
    fournisseur.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, fournisseur);
  }
}

export async function deconnexion() {
  await signOut(auth);
  if (Capacitor.isNativePlatform()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch (e) {
      console.error('Déconnexion native impossible :', e);
    }
  }
}

// Transforme le code d'erreur Firebase en message lisible.
// Renvoie un texte vide si l'utilisateur a simplement annulé la connexion Google.
export function messageErreur(e: any): string {
  const code = e && e.code ? e.code : '';
  const texte = e && e.message ? String(e.message) : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
  if (texte.toLowerCase().indexOf('cancel') >= 0) return '';
  if (code === 'auth/invalid-credential') return 'Email ou mot de passe incorrect.';
  if (code === 'auth/email-already-in-use') return 'Cet email est déjà utilisé.';
  if (code === 'auth/weak-password') return 'Mot de passe trop court (6 caractères minimum).';
  if (code === 'auth/invalid-email') return "L'adresse email est invalide.";
  if (code === 'auth/network-request-failed') return 'Problème de connexion internet.';
  if (code === 'auth/too-many-requests') return 'Trop de tentatives, réessaie plus tard.';
  if (code === 'auth/popup-blocked') return 'Le navigateur a bloqué la fenêtre Google : autorise les popups pour ce site.';
  if (code === 'auth/account-exists-with-different-credential') return 'Un compte existe déjà avec cet email, mais avec une autre méthode de connexion.';
  if (code === 'auth/operation-not-allowed') return "Cette méthode de connexion n'est pas activée dans Firebase (Authentication, Méthode de connexion).";
  return 'Une erreur est survenue : ' + code + (texte ? ' — ' + texte : '');
}