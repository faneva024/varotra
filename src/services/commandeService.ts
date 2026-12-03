import {
  collection, doc, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, where, writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase';
import { utilisateur } from '@/services/session';
import { Produit } from '@/services/produitService';

export interface Commande {
  id: string;
  produitId: string;
  produitTitre: string;
  miniature: string;
  type: string;          // "vente" ou "location"
  quantite: number;
  prixUnitaire: number;
  nbJours: number;       // 1 pour une vente
  dateDebut: string;     // "AAAA-MM-JJ" (location seulement)
  dateFin: string;
  total: number;
  clientId: string;
  clientNom: string;
  clientEmail: string;
  statut: string;        // en_attente, validee, refusee, terminee
  creeLe: Date;
}

function versCommande(id: string, d: any): Commande {
  return {
    id: id,
    produitId: d.produitId || '',
    produitTitre: d.produitTitre || '',
    miniature: d.miniature || '',
    type: d.type || 'vente',
    quantite: Number(d.quantite) || 0,
    prixUnitaire: Number(d.prixUnitaire) || 0,
    nbJours: Number(d.nbJours) || 1,
    dateDebut: d.dateDebut || '',
    dateFin: d.dateFin || '',
    total: Number(d.total) || 0,
    clientId: d.clientId || '',
    clientNom: d.clientNom || '',
    clientEmail: d.clientEmail || '',
    statut: d.statut || 'en_attente',
    creeLe: d.creeLe && d.creeLe.toDate ? d.creeLe.toDate() : new Date(),
  };
}

export function libelleStatut(s: string): string {
  if (s === 'en_attente') return 'En attente';
  if (s === 'validee') return 'Validée';
  if (s === 'refusee') return 'Refusée';
  if (s === 'terminee') return 'Terminée';
  return s;
}

export function couleurStatut(s: string): string {
  if (s === 'en_attente') return 'warning';
  if (s === 'validee') return 'primary';
  if (s === 'refusee') return 'danger';
  if (s === 'terminee') return 'success';
  return 'medium';
}

export function messageErreurCommande(e: any): string {
  const message = e && e.message ? e.message : '';
  if (message.indexOf('STOCK_INSUFFISANT') >= 0) return 'Stock insuffisant pour valider cette commande.';
  if (message.indexOf('PROPRE_PRODUIT') >= 0) return 'Vous êtes propriétaire de ce produit et ne pouvez pas le commander.';
  if (message.indexOf('PRODUIT_INTROUVABLE') >= 0) return 'Le produit de cette commande n\'existe plus.';
  if (message.indexOf('COMMANDE_INTROUVABLE') >= 0) return 'Commande introuvable.';
  if (message.indexOf('CHANGEMENT_IMPOSSIBLE') >= 0) return 'Ce changement de statut n\'est pas possible.';
  const code = e && e.code ? e.code : '';
  if (code === 'permission-denied') return 'Action refusée par les règles de sécurité (stock, prix ou rôle incorrect).';
  if (code === 'unavailable') return 'Problème de connexion internet.';
  return 'Une erreur est survenue : ' + (code || message);
}

export function messageErreurLectureCommandes(e: any): string {
  const code = e && e.code ? e.code : '';
  const message = e && e.message ? e.message : '';
  if (code === 'permission-denied') return 'Accès refusé pour consulter ces commandes.';
  if (code === 'unavailable') return 'Problème de connexion internet.';
  return 'Impossible de charger les commandes : ' + (code || message);
}

// Date du jour au format AAAA-MM-JJ (heure locale)
export function dateDuJour(): string {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const jour = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + mois + '-' + jour;
}

// Nombre de jours de location, premier et dernier jour compris (0 si dates invalides)
export function calculerNbJours(debut: string, fin: string): number {
  if (debut === '' || fin === '') return 0;
  const d1 = new Date(debut + 'T00:00:00');
  const d2 = new Date(fin + 'T00:00:00');
  const jours = Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1;
  if (isNaN(jours) || jours < 1) return 0;
  return jours;
}

// Texte de la notification envoyée au client quand le vendeur change le statut
function texteNotificationClient(nouveauStatut: string, type: string, titreProduit: string) {
  if (nouveauStatut === 'validee') {
    return { titre: 'Commande validée', message: 'Ta commande « ' + titreProduit + ' » a été validée.' };
  }
  if (nouveauStatut === 'refusee') {
    return { titre: 'Commande refusée', message: 'Ta commande « ' + titreProduit + ' » a été refusée.' };
  }
  if (type === 'location') {
    return { titre: 'Location terminée', message: 'La location de « ' + titreProduit + ' » est terminée. Merci !' };
  }
  return { titre: 'Commande livrée', message: 'Ta commande « ' + titreProduit + ' » est livrée. Merci !' };
}

// Crée la commande ET la notification pour le vendeur, dans le même lot
export async function creerCommande(
  produit: Produit, quantite: number, dateDebut: string, dateFin: string, nbJours: number
): Promise<string> {
  const u = utilisateur.value;
  if (!u) throw new Error('Non connecté');
  if (produit.creePar === u.uid) throw new Error('PROPRE_PRODUIT');
  const jours = produit.type === 'location' ? nbJours : 1;
  const nomClient = u.displayName || u.email || 'Un client';

  const refCommande = doc(collection(db, 'commandes'));
  const refNotif = doc(collection(db, 'notifications'));
  const lot = writeBatch(db);

  lot.set(refCommande, {
    produitId: produit.id,
    vendeurId: produit.creePar,
    produitTitre: produit.titre,
    miniature: produit.miniature,
    type: produit.type,
    quantite: quantite,
    prixUnitaire: produit.prix,
    nbJours: jours,
    dateDebut: produit.type === 'location' ? dateDebut : '',
    dateFin: produit.type === 'location' ? dateFin : '',
    total: produit.prix * quantite * jours,
    clientId: u.uid,
    clientNom: u.displayName || '',
    clientEmail: u.email || '',
    statut: 'en_attente',
    creeLe: serverTimestamp(),
    majLe: serverTimestamp(),
  });

  lot.set(refNotif, {
    type: 'commande-recue',
    destinataireRole: '',
    destinataireId: produit.creePar,
    auteurId: u.uid,
    commandeId: refCommande.id,
    titre: 'Nouvelle commande',
    message: nomClient + ' a commandé ' + quantite + ' × ' + produit.titre,
    luePar: [],
    creeLe: serverTimestamp(),
  });

  await lot.commit();
  return refCommande.id;
}

// Vendeur : commandes reçues. Client : achats effectués.
export function ecouterCommandes(
  mode: 'ventes' | 'achats',
  uid: string,
  onChange: (liste: Commande[]) => void,
  onErreur: (e: any) => void
): () => void {
  const champ = mode === 'ventes' ? 'vendeurId' : 'clientId';
  const q = query(collection(db, 'commandes'), where(champ, '==', uid));
  return onSnapshot(q, (snap) => {
      const liste: Commande[] = [];
      snap.forEach((d) => liste.push(versCommande(d.id, d.data())));
      liste.sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime());
      onChange(liste);
    },
    onErreur
  );
}

// Change le statut, met le stock à jour ET prévient le client, dans la même transaction
export async function changerStatut(idCommande: string, nouveauStatut: string) {
  const acteur = utilisateur.value;
  const acteurUid = acteur ? acteur.uid : '';

  await runTransaction(db, async (transaction) => {
    const refCommande = doc(db, 'commandes', idCommande);
    const snapCommande = await transaction.get(refCommande);
    if (!snapCommande.exists()) throw new Error('COMMANDE_INTROUVABLE');
    const c = snapCommande.data();
    const ancien = c.statut;

    const refProduit = doc(db, 'produits', c.produitId);
    const snapProduit = await transaction.get(refProduit);

    let nouveauStock: number | null = null; // null = le stock ne change pas

    if (ancien === 'en_attente' && nouveauStatut === 'validee') {
      if (!snapProduit.exists()) throw new Error('PRODUIT_INTROUVABLE');
      const stock = Number(snapProduit.data().stock) || 0;
      if (stock < c.quantite) throw new Error('STOCK_INSUFFISANT');
      nouveauStock = stock - c.quantite;
    } else if (ancien === 'en_attente' && nouveauStatut === 'refusee') {
      // rien à faire sur le stock
    } else if (ancien === 'validee' && nouveauStatut === 'terminee') {
      // Une location rendue remet les exemplaires en stock
      if (c.type === 'location' && snapProduit.exists()) {
        nouveauStock = (Number(snapProduit.data().stock) || 0) + c.quantite;
      }
    } else {
      throw new Error('CHANGEMENT_IMPOSSIBLE');
    }

    transaction.update(refCommande, { statut: nouveauStatut, majLe: serverTimestamp() });
    if (nouveauStock !== null) {
      transaction.update(refProduit, { stock: nouveauStock, majLe: serverTimestamp() });
    }

    // Notification pour le client
    const texte = texteNotificationClient(nouveauStatut, c.type, c.produitTitre || 'ton produit');
    const refNotif = doc(collection(db, 'notifications'));
    transaction.set(refNotif, {
      destinataireRole: '',
      destinataireId: c.clientId,
      type: 'commande',
      auteurId: acteurUid,
      commandeId: idCommande,
      titre: texte.titre,
      message: texte.message,
      luePar: [],
      creeLe: serverTimestamp(),
    });
  });
}