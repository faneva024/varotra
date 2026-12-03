import { arrayRemove, arrayUnion, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export function ecouterFavoris(
  uid: string,
  onChange: (ids: string[]) => void,
  onErreur: (erreur: unknown) => void
): () => void {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      const favoris: unknown = snap.exists() ? snap.data().favoris : [];
      onChange(Array.isArray(favoris) ? favoris.filter((id): id is string => typeof id === 'string') : []);
    },
    onErreur
  );
}

export async function basculerFavori(uid: string, produitId: string, estFavori: boolean) {
  await updateDoc(doc(db, 'users', uid), {
    favoris: estFavori ? arrayRemove(produitId) : arrayUnion(produitId),
  });
}
