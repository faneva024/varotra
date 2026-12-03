<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <h1>Publications à valider</h1>
        <p>Examine les nouveaux produits avant leur mise en ligne.</p>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="centre" v-if="chargement">
        <ion-spinner name="crescent" color="primary"></ion-spinner>
      </div>
      <div class="erreur" v-if="erreur" role="alert">{{ erreur }}</div>
      <div class="vide" v-if="!chargement && !erreur && publications.length === 0">
        <ion-icon :icon="checkmarkDoneOutline"></ion-icon>
        <p>Aucune publication à valider.</p>
      </div>

      <article v-for="p in publications" :key="p.id" class="publication">
        <img v-if="p.miniature" :src="p.miniature" :alt="p.titre" class="photo" />
        <div v-else class="photo sans-photo"><ion-icon :icon="imageOutline"></ion-icon></div>

        <div class="infos">
          <div class="badges">
            <span class="etiquette" :class="p.type">{{ p.type === 'vente' ? 'Vente' : 'Location' }}</span>
            <span class="attente">À valider</span>
          </div>
          <h2>{{ p.titre }}</h2>
          <strong class="prix">{{ formatAriary(p.prix) }}<small v-if="p.type === 'location'"> / jour</small></strong>
          <p class="description">{{ p.description || 'Aucune description.' }}</p>
          <p class="stock">Stock : {{ p.stock }}</p>
        </div>

        <div class="actions">
          <ion-button fill="outline" color="danger" :disabled="idEnCours === p.id"
            @click="decider(p, 'refusee')">
            Refuser
          </ion-button>
          <ion-button class="approuver" :disabled="idEnCours === p.id"
            @click="decider(p, 'publiee')">
            Valider
          </ion-button>
        </div>
      </article>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonPage, IonHeader, IonContent, IonButton, IonIcon, IonSpinner, alertController,
} from '@ionic/vue';
import { checkmarkDoneOutline, imageOutline } from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import {
  changerStatutPublication, listerEnAttente, messageErreurFirestore, Produit,
} from '@/services/produitService';
import type { StatutPublication } from '@/services/produitService';
import { formatAriary } from '@/services/produitService';

const publications = ref<Produit[]>([]);
const chargement = ref(true);
const erreur = ref('');
const idEnCours = ref('');

onMounted(charger);

async function charger() {
  erreur.value = '';
  chargement.value = true;
  try {
    publications.value = await listerEnAttente();
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  } finally {
    chargement.value = false;
  }
}

async function decider(produit: Produit, statut: Exclude<StatutPublication, 'en_attente'>) {
  const approuver = statut === 'publiee';
  const alerte = await alertController.create({
    header: approuver ? 'Valider la publication' : 'Refuser la publication',
    message: approuver
      ? '« ' + produit.titre + ' » sera visible dans le catalogue.'
      : '« ' + produit.titre + ' » ne sera pas visible. Le vendeur pourra la modifier puis la renvoyer.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: approuver ? 'Valider' : 'Refuser', role: 'confirm' },
    ],
  });
  await alerte.present();
  const resultat = await alerte.onDidDismiss();
  if (resultat.role !== 'confirm') return;

  erreur.value = '';
  idEnCours.value = produit.id;
  try {
    await changerStatutPublication(
      produit.id,
      statut,
      approuver ? '' : 'Publication refusée par l’administrateur.'
    );
    publications.value = publications.value.filter((p) => p.id !== produit.id);
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  } finally {
    idEnCours.value = '';
  }
}
</script>

<style scoped>
.hero {
  padding: calc(var(--ion-safe-area-top, 0px) + 20px) 20px 20px;
  border-radius: 0 0 28px 28px;
  background: var(--encre);
  color: #fff;
}
.hero h1 { margin: 0; font-size: 24px; font-weight: 800; }
.hero p { margin: 6px 0 0; color: #aab1c0; font-size: 14px; }
.centre { display: flex; justify-content: center; padding: 40px 0; }
.erreur {
  padding: 12px 14px; margin-bottom: 14px; border-radius: 14px;
  background: #fdecec; color: var(--danger); font-size: 14px;
}
.vide { padding: 56px 0; text-align: center; color: var(--gris); }
.vide ion-icon { font-size: 48px; color: var(--accent); }
.publication {
  margin-bottom: 16px; overflow: hidden; border-radius: var(--rayon);
  background: var(--surface); box-shadow: var(--ombre);
}
.photo {
  display: block; width: 100%; height: 190px; object-fit: cover;
  background: var(--encre-2);
}
.sans-photo { display: grid; place-items: center; color: #aab1c0; font-size: 48px; }
.infos { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 16px; }
.badges { display: flex; gap: 8px; }
.etiquette, .attente { padding: 5px 11px; border-radius: 99px; font-size: 12px; font-weight: 800; }
.etiquette.vente { background: var(--encre); color: #fff; }
.etiquette.location { background: var(--accent); color: var(--encre); }
.attente { background: #fff1cc; color: #7a5200; }
.infos h2 { margin: 0; color: var(--texte); font-size: 19px; font-weight: 800; }
.prix { color: var(--encre); font-size: 20px; }
.prix small { color: var(--gris); font-size: 13px; }
.description { margin: 0; color: var(--gris); line-height: 1.5; white-space: pre-line; }
.stock { margin: 0; color: var(--gris); font-size: 13px; }
.actions { display: flex; gap: 10px; padding: 0 16px 16px; }
.actions ion-button { flex: 1; margin: 0; --border-radius: 14px; font-weight: 800; text-transform: none; }
.actions ion-button.approuver {
  --background: var(--accent); --background-activated: #b4db45;
  --color: var(--encre); --box-shadow: none;
}
</style>
