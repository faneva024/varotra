import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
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

export async function deconnexion() {
  await signOut(auth);
}

// Transforme le code d'erreur Firebase en message lisible
export function messageErreur(e: any): string {
  const code = e && e.code ? e.code : '';
  if (code === 'auth/invalid-credential') return 'Email ou mot de passe incorrect.';
  if (code === 'auth/email-already-in-use') return 'Cet email est déjà utilisé.';
  if (code === 'auth/weak-password') return 'Mot de passe trop court (6 caractères minimum).';
  if (code === 'auth/invalid-email') return "L'adresse email est invalide.";
  if (code === 'auth/network-request-failed') return 'Problème de connexion internet.';
  if (code === 'auth/too-many-requests') return 'Trop de tentatives, réessaie plus tard.';
  if (code === 'auth/operation-not-allowed') return "La méthode Email/Mot de passe n'est pas activée dans Firebase.";
  return 'Une erreur est survenue : ' + code;
}