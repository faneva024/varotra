import {
  collection, doc, getDoc, getDocs, onSnapshot, orderBy, or, query,
  serverTimestamp, where, writeBatch,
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
  creePar: string;
  statutPublication: StatutPublication;
  motifRefus: string;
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

function notificationPublication(produitId: string, auteurId: string, titre: string) {
  return {
    type: 'publication',
    produitId: produitId,
    commandeId: '',
    destinataireRole: 'admin',
    destinataireId: '',
    auteurId: auteurId,
    titre: 'Publication à valider',
    message: 'Une publication est en attente : ' + titre,
    luePar: [],
    creeLe: serverTimestamp(),
  };
}

function versProduit(id: string, d: any): Produit {
  return {
    id: id,
    titre: d.titre || '',
    description: d.description || '',
    type: d.type || 'vente',
    categorie: String(d.categorie || '').trim(),
    prix: Number(d.prix) || 0,
    stock: Number(d.stock) || 0,
    disponible: d.disponible !== false,
    miniature: d.miniature || '',
    nbImages: d.nbImages || 0,
    creePar: d.creePar || '',
    // anciens produits sans statut : considérés comme déjà publiés
    statutPublication: d.statutPublication || 'publiee',
    motifRefus: d.motifRefus || '',
  };
}

export function formatAriary(montant: number): string {
  return Math.round(montant).toLocaleString('fr-FR') + ' Ar';
}

export function messageErreurFirestore(e: any): string {
  const code = e && e.code ? e.code : '';
  const message = e && e.message ? String(e.message) : '';
  if (message === 'PUBLICATION_INTROUVABLE') return 'Cette publication n’existe plus.';
  if (message === 'PUBLICATION_DEJA_TRAITEE') return 'Cette publication a déjà été traitée.';
  if (message === 'PUBLICATION_PROPRE') return 'Tu ne peux pas valider ta propre publication.';
  if (code === 'permission-denied') return "Action refusée : vérifie tes droits ou les règles Firestore.";
  if (code === 'unavailable') return 'Problème de connexion internet.';
  return 'Une erreur est survenue : ' + code + (message ? ' — ' + message : '');
}

// Liste en temps réel : appelle onChange à chaque modification.
// Renvoie une fonction pour arrêter l'écoute.
export function ecouterProduits(onChange: (liste: Produit[]) => void, onErreur: (e: any) => void): () => void {
  const u = utilisateur.value;
  if (!u) {
    onErreur(new Error('Non connecté'));
    return () => {};
  }
  const q = query(
    collection(db, 'produits'),
    or(
      where('statutPublication', '==', 'publiee'),
      where('creePar', '==', u.uid)
    )
  );
  return onSnapshot(
    q,
    (snap) => {
      const liste = snap.docs
        .slice()
        .sort((a, b) => (b.data().creeLe?.toMillis?.() || 0) - (a.data().creeLe?.toMillis?.() || 0))
        .map((d) => versProduit(d.id, d.data()));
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

export type StatutPublication = 'en_attente' | 'publiee' | 'refusee';

export async function creerProduit(donnees: DonneesProduit, images: string[], miniature: string): Promise<string> {
  const auteur = utilisateur.value;
  if (!auteur) throw new Error('Non connecté');

  const refProduit = doc(collection(db, 'produits'));
  const refNotification = doc(collection(db, 'notifications'));
  const lot = writeBatch(db);
  lot.set(refProduit, {
    titre: donnees.titre,
    description: donnees.description,
    type: donnees.type,
    categorie: donnees.categorie,            // voir la remarque plus bas
    prix: donnees.prix,
    stock: donnees.stock,
    disponible: donnees.disponible,
    miniature: miniature,
    nbImages: images.length,
    creePar: auteur.uid,
    statutPublication: 'en_attente',         // AJOUT : toujours en attente au départ
    motifRefus: '',
    creeLe: serverTimestamp(),
    majLe: serverTimestamp(),
  });
  for (let i = 0; i < images.length; i++) {
    const refImage = doc(collection(db, 'produits', refProduit.id, 'images'));
    lot.set(refImage, { contenu: images[i], ordre: i });
  }
  lot.set(refNotification, notificationPublication(refProduit.id, auteur.uid, donnees.titre));
  await lot.commit();
  return refProduit.id;
}

// Remplace les données ET toutes les images par celles fournies
export async function modifierProduit(id: string, donnees: DonneesProduit, images: string[], miniature: string) {
  const auteur = utilisateur.value;
  if (!auteur) throw new Error('Non connecté');

  const refProduit = doc(db, 'produits', id);
  const refNotification = doc(collection(db, 'notifications'));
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
    categorie: donnees.categorie,
    statutPublication: 'en_attente',   // toute modification doit être revalidée
    motifRefus: '',
    nbImages: images.length,
    majLe: serverTimestamp(),
  });
  anciennes.forEach((d) => lot.delete(d.ref));
  for (let i = 0; i < images.length; i++) {
    const refImage = doc(collection(db, 'produits', id, 'images'));
    lot.set(refImage, { contenu: images[i], ordre: i });
  }
  lot.set(refNotification, notificationPublication(id, auteur.uid, donnees.titre));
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

// Pour l'admin : valider ou refuser une publication
export async function changerStatutPublication(id: string, statut: 'publiee' | 'refusee', motif = '') {
  const auteur = utilisateur.value;
  if (!auteur) throw new Error('Non connecté');

  const refProduit = doc(db, 'produits', id);
  const snap = await getDoc(refProduit);
  if (!snap.exists()) throw new Error('PUBLICATION_INTROUVABLE');

  const produit = versProduit(snap.id, snap.data());
  if (produit.creePar === auteur.uid) {
    throw new Error('PUBLICATION_PROPRE');
  }
  if (produit.statutPublication !== 'en_attente') {
    throw new Error('PUBLICATION_DEJA_TRAITEE');
  }

  const lot = writeBatch(db);
  lot.update(refProduit, {
    statutPublication: statut,
    motifRefus: statut === 'refusee' ? motif : '',
    majLe: serverTimestamp(),
  });
  if (produit.creePar) {
    const refNotification = doc(collection(db, 'notifications'));
    lot.set(refNotification, {
      type: 'publication',
      produitId: id,
      statutPublication: statut,
      commandeId: '',
      destinataireRole: '',
      destinataireId: produit.creePar,
      auteurId: auteur.uid,
      titre: statut === 'publiee' ? 'Publication validée' : 'Publication refusée',
      message: statut === 'publiee'
        ? 'Ta publication « ' + produit.titre + ' » est maintenant visible.'
        : 'Ta publication « ' + produit.titre + ' » a été refusée.' + (motif ? ' Motif : ' + motif : ''),
      luePar: [],
      creeLe: serverTimestamp(),
    });
  }
  await lot.commit();
}

// Pour l'admin : la file de validation
export async function listerEnAttente(): Promise<Produit[]> {
  const q = query(collection(db, 'produits'), where('statutPublication', '==', 'en_attente'));
  const snap = await getDocs(q);
  const uidAdmin = utilisateur.value ? utilisateur.value.uid : '';
  return snap.docs
    .map((d) => versProduit(d.id, d.data()))
    .filter((produit) => produit.creePar !== uidAdmin);
}

// Pour le vendeur : ses propres publications, quel que soit leur statut
export async function listerMesProduits(uid: string) {
  const q = query(collection(db, 'produits'), where('creePar', '==', uid));
  return await getDocs(q);
}