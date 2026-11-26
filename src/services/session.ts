import { ref } from 'vue';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/firebase';

// Utilisateur connecté (null si personne)
export const utilisateur = ref<User | null>(null);
// Rôle lu dans Firestore : "client" ou "admin"
export const role = ref<string>('');
// Vrai pendant une inscription : c'est alors authService qui crée le profil
export const inscriptionEnCours = ref(false);

// Cette promesse est terminée quand Firebase a fini de vérifier
// si quelqu'un était déjà connecté au démarrage de l'application.
export const authPret = new Promise<void>((resolve) => {
  onAuthStateChanged(auth, async (u) => {
    utilisateur.value = u;
    role.value = '';
    if (u && !inscriptionEnCours.value) {
      try {
        const refProfil = doc(db, 'users', u.uid);
        const snap = await getDoc(refProfil);
        if (snap.exists()) {
          role.value = snap.data().role;
        } else {
          // Profil absent : on le crée avec le rôle "client"
          await setDoc(refProfil, {
            nom: u.displayName || '',
            email: u.email || '',
            role: 'client',
            creeLe: serverTimestamp(),
          });
          role.value = 'client';
        }
      } catch (e) {
        console.error('Lecture du profil impossible :', e);
      }
    }
    resolve();
  });
});