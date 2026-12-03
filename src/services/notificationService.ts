import { ref, computed } from 'vue';
import {
  arrayUnion, collection, doc, onSnapshot, query, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { toastController } from '@ionic/vue';
import { db } from '@/firebase';

export interface Notif {
  id: string;
  type: 'commande' | 'commande-recue' | 'publication';
  titre: string;
  message: string;
  commandeId: string;
  produitId: string;
  creeLe: Date;
  lue: boolean;      // lue par l'utilisateur connecté
}

// Liste des notifications de l'utilisateur connecté (la plus récente en premier)
export const notifications = ref<Notif[]>([]);
export const nbNonLues = computed(() => {
  let nb = 0;
  for (let i = 0; i < notifications.value.length; i++) {
    if (!notifications.value[i].lue) nb = nb + 1;
  }
  return nb;
});

let arreter: (() => void) | null = null;
let uidCourant = '';

// Affiche une alerte dans l'application, et une notification Android si on est sur le téléphone
async function alerter(titre: string, message: string) {
  try {
    const toast = await toastController.create({
      header: titre,
      message: message,
      duration: 5000,
      position: 'top',
      color: 'primary',
    });
    await toast.present();
  } catch (e) {
    console.error('Alerte impossible :', e);
  }
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          { id: Math.floor(Date.now() % 2000000000), title: titre, body: message },
        ],
      });
    } catch (e) {
      console.error('Notification locale impossible :', e);
    }
  }
}

// Démarre l'écoute : l'admin reçoit les notifications "admin", le client les siennes
export function demarrerNotifications(estAdmin: boolean, uid: string) {
  arreterNotifications();
  uidCourant = uid;

  if (Capacitor.isNativePlatform()) {
    LocalNotifications.requestPermissions().catch((e) => console.error(e));
  }

  const q = estAdmin
    ? query(collection(db, 'notifications'), where('destinataireRole', '==', 'admin'))
    : query(collection(db, 'notifications'), where('destinataireId', '==', uid));

  let premiereLecture = true;
  arreter = onSnapshot(
    q,
    (snap) => {
      const liste: Notif[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const luePar: string[] = data.luePar || [];
        liste.push({
          id: d.id,
          type: data.type === 'publication'
            ? 'publication'
            : data.type === 'commande-recue' ? 'commande-recue' : 'commande',
          titre: data.titre || '',
          message: data.message || '',
          commandeId: data.commandeId || '',
          produitId: data.produitId || '',
          creeLe: data.creeLe && data.creeLe.toDate ? data.creeLe.toDate() : new Date(),
          lue: luePar.indexOf(uidCourant) >= 0,
        });
      });
      liste.sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime());
      notifications.value = liste;

      // On n'alerte pas pour les notifications déjà présentes au démarrage
      if (!premiereLecture) {
        snap.docChanges().forEach((chg) => {
          if (chg.type === 'added' && !chg.doc.metadata.hasPendingWrites) {
            const data = chg.doc.data();
            alerter(data.titre || 'Notification', data.message || '');
          }
        });
      }
      premiereLecture = false;
    },
    (e) => {
      console.error('Écoute des notifications impossible :', e);
    }
  );
}

export function arreterNotifications() {
  if (arreter) {
    arreter();
    arreter = null;
  }
  notifications.value = [];
  uidCourant = '';
}

export async function marquerLue(id: string) {
  if (uidCourant === '') return;
  try {
    await updateDoc(doc(db, 'notifications', id), { luePar: arrayUnion(uidCourant) });
  } catch (e) {
    console.error('Marquage impossible :', e);
  }
}

export async function marquerToutesLues() {
  if (uidCourant === '') return;
  try {
    const lot = writeBatch(db);
    for (let i = 0; i < notifications.value.length; i++) {
      const n = notifications.value[i];
      if (!n.lue) {
        lot.update(doc(db, 'notifications', n.id), { luePar: arrayUnion(uidCourant) });
      }
    }
    await lot.commit();
  } catch (e) {
    console.error('Marquage impossible :', e);
  }
}