import {
  collection, doc, getDoc, getDocs, onSnapshot, orderBy, query,
  serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase';
import { utilisateur } from '@/services/session';

export interface Produit {
  id: string;
  titre: string;
  description: string;
  type: string;        // "vente" ou "location"
  categorie: string;   // ex : "SUV", "Berline", "Citadine"...
  prix: number;
  stock: number;
  disponible: boolean;
  miniature: string;
  nbImages: number;
}

export interface DonneesProduit {
  titre: string;
  description: string;
  type: string;
  categorie: string;
  prix: number;
  stock: number;
  disponible: boolean;
}

export interface Categorie {
  id: string;
  nom: string;
}

let cacheCategories: Categorie[] | null = null;

export async function obtenirCategories(): Promise<Categorie[]> {
  if (cacheCategories) return cacheCategories;
  const snap = await getDocs(collection(db, 'categorie'));
  const liste: Categorie[] = [];
  snap.forEach((d) => {
    const nom = d.data().nom_categorie;
    if (nom) liste.push({ id: d.id, nom: String(nom) });
  });
  liste.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  cacheCategories = liste;
  return liste;
}

function versProduit(id: string, d: any): Produit {
  return {
    id: id,
    titre: d.titre || '',
    description: d.description || '',
    type: d.type || 'vente',
   categorie: String(d.categorie || '').trim(),   // anciens produits sans catégorie
    prix: Number(d.prix) || 0,
    stock: Number(d.stock) || 0,
    disponible: d.disponible !== false,
    miniature: d.miniature || '',
    nbImages: d.nbImages || 0,
  };
}


export function formatAriary(montant: number): string {
  return Math.round(montant).toLocaleString('fr-FR') + ' Ar';
}

export function messageErreurFirestore(e: any): string {
  const code = e && e.code ? e.code : '';
  if (code === 'permission-denied') return "Action refusée : il faut être admin (ou les règles ne sont pas déployées).";
  if (code === 'unavailable') return 'Problème de connexion internet.';
  return 'Une erreur est survenue : ' + code + ' — ' + (e && e.message ? e.message : '');
}

// Liste en temps réel : appelle onChange à chaque modification.
// Renvoie une fonction pour arrêter l'écoute.
export function ecouterProduits(onChange: (liste: Produit[]) => void, onErreur: (e: any) => void): () => void {
  const q = query(collection(db, 'produits'), orderBy('creeLe', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const liste: Produit[] = [];
      snap.forEach((d) => liste.push(versProduit(d.id, d.data())));
      onChange(liste);
    },
    onErreur
  );
}

export async function obtenirProduit(id: string): Promise<Produit | null> {
  const snap = await getDoc(doc(db, 'produits', id));
  if (!snap.exists()) return null;
  return versProduit(snap.id, snap.data());
}

export async function obtenirImages(id: string): Promise<string[]> {
  const q = query(collection(db, 'produits', id, 'images'), orderBy('ordre'));
  const snap = await getDocs(q);
  const images: string[] = [];
  snap.forEach((d) => images.push(d.data().contenu));
  return images;
}

export async function creerProduit(donnees: DonneesProduit, images: string[], miniature: string): Promise<string> {
  const refProduit = doc(collection(db, 'produits'));
  const lot = writeBatch(db);
  lot.set(refProduit, {
    titre: donnees.titre,
    description: donnees.description,
    type: donnees.type,
    prix: donnees.prix,
    stock: donnees.stock,
    disponible: donnees.disponible,
    miniature: miniature,
    nbImages: images.length,
    creePar: utilisateur.value ? utilisateur.value.uid : '',
    creeLe: serverTimestamp(),
    majLe: serverTimestamp(),
  });
  for (let i = 0; i < images.length; i++) {
    const refImage = doc(collection(db, 'produits', refProduit.id, 'images'));
    lot.set(refImage, { contenu: images[i], ordre: i });
  }
  await lot.commit();
  return refProduit.id;
}

// Remplace les données ET toutes les images par celles fournies
export async function modifierProduit(id: string, donnees: DonneesProduit, images: string[], miniature: string) {
  const refProduit = doc(db, 'produits', id);
  const anciennes = await getDocs(collection(db, 'produits', id, 'images'));
  const lot = writeBatch(db);
  lot.update(refProduit, {
    titre: donnees.titre,
    description: donnees.description,
    type: donnees.type,
    prix: donnees.prix,
    stock: donnees.stock,
    disponible: donnees.disponible,
    miniature: miniature,
    nbImages: images.length,
    majLe: serverTimestamp(),
  });
  anciennes.forEach((d) => lot.delete(d.ref));
  for (let i = 0; i < images.length; i++) {
    const refImage = doc(collection(db, 'produits', id, 'images'));
    lot.set(refImage, { contenu: images[i], ordre: i });
  }
  await lot.commit();
}

// Firestore ne supprime pas les sous-collections tout seul : on les supprime d'abord
export async function supprimerProduit(id: string) {
  const images = await getDocs(collection(db, 'produits', id, 'images'));
  const lot = writeBatch(db);
  images.forEach((d) => lot.delete(d.ref));
  lot.delete(doc(db, 'produits', id));
  await lot.commit();
}