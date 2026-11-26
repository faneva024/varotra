<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/home"></ion-back-button></ion-buttons>
        <ion-title>{{ produit ? produit.titre : 'Produit' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <p v-if="chargement" class="ion-padding">Chargement...</p>
      <ion-text color="danger" v-if="erreur"><p class="ion-padding">{{ erreur }}</p></ion-text>

      <div v-if="produit">
        <div class="galerie">
          <img v-for="(img, i) in images" :key="i" :src="img" />
        </div>
        <div class="ion-padding">
          <h2>{{ produit.titre }}</h2>
          <h3>
            {{ formatAriary(produit.prix) }}<span v-if="produit.type === 'location'"> / jour</span>
          </h3>
          <ion-badge :color="produit.type === 'vente' ? 'primary' : 'tertiary'">{{ produit.type }}</ion-badge>
          <ion-badge color="medium" v-if="!produit.disponible" class="espace">Indisponible</ion-badge>
          <p class="description">{{ produit.description }}</p>

          <ion-button v-if="role !== 'admin'" expand="block" disabled>
            Commander (bientôt disponible)
          </ion-button>

          <div v-if="role === 'admin'">
            <ion-button expand="block" @click="router.push('/produit/' + produit.id + '/modifier')">
              Modifier
            </ion-button>
            <ion-button expand="block" color="danger" @click="confirmerSuppression">Supprimer</ion-button>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton,
  IonContent, IonBadge, IonText, alertController, onIonViewWillEnter,
} from '@ionic/vue';
import { role } from '@/services/session';
import {
  Produit, obtenirProduit, obtenirImages, supprimerProduit, formatAriary, messageErreurFirestore,
} from '@/services/produitService';

const route = useRoute();
const router = useRouter();
const idProduit = String(route.params.id);

const produit = ref<Produit | null>(null);
const images = ref<string[]>([]);
const chargement = ref(true);
const erreur = ref('');

// Rechargé à chaque fois qu'on revient sur la page (après une modification)
onIonViewWillEnter(async () => {
  chargement.value = true;
  erreur.value = '';
  try {
    produit.value = await obtenirProduit(idProduit);
    if (!produit.value) {
      erreur.value = 'Produit introuvable.';
    } else {
      images.value = await obtenirImages(idProduit);
    }
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  }
  chargement.value = false;
});

async function confirmerSuppression() {
  const alerte = await alertController.create({
    header: 'Supprimer',
    message: 'Supprimer définitivement ce produit ?',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: async () => {
          try {
            await supprimerProduit(idProduit);
            router.replace('/home');
          } catch (e) {
            erreur.value = messageErreurFirestore(e);
          }
        },
      },
    ],
  });
  await alerte.present();
}
</script>

<style scoped>
.galerie { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 4px; }
.galerie img { flex: 0 0 100%; max-height: 320px; object-fit: cover; scroll-snap-align: start; }
.description { white-space: pre-line; }
.espace { margin-left: 6px; }
</style>