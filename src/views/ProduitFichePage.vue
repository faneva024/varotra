<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="transparente">
        <ion-buttons slot="start">
          <ion-back-button default-href="/home" text=""></ion-back-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <div class="centre" v-if="chargement"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
      <div class="erreur" v-if="erreur">{{ erreur }}</div>

      <div v-if="produit">
        <div class="galerie-zone">
          <div class="galerie" @scroll="surDefilement">
            <img v-for="(img, i) in images" :key="i" :src="img" :alt="produit.titre" />
            <div v-if="images.length === 0" class="sans-photo"><ion-icon :icon="imageOutline"></ion-icon></div>
          </div>
          <div class="points" v-if="images.length > 1">
            <span v-for="(img, i) in images" :key="i" class="point" :class="{ actif: i === indexImage }"></span>
          </div>
        </div>

        <div class="feuille">
          <div class="badges">
            <span class="etiquette" :class="produit.type">{{ produit.type === 'vente' ? 'Vente' : 'Location' }}</span>
            <span class="etiquette indispo" v-if="!produit.disponible || produit.stock <= 0">Indisponible</span>
          </div>
          <h1>{{ produit.titre }}</h1>
          <p class="prix">{{ formatAriary(produit.prix) }}<small v-if="produit.type === 'location'"> / jour</small></p>

          <div class="stock">
            <ion-icon :icon="cubeOutline"></ion-icon>
            <span>{{ produit.stock > 0 ? produit.stock + ' en stock' : 'Rupture de stock' }}</span>
          </div>

          <h2>Description</h2>
          <p class="description">{{ produit.description || 'Aucune description.' }}</p>
        </div>
      </div>
    </ion-content>

    <ion-footer class="ion-no-border" v-if="produit">
      <div class="actions">
        <template v-if="role === 'admin'">
          <ion-button fill="outline" @click="router.push('/produit/' + produit.id + '/modifier')">
            <ion-icon slot="start" :icon="createOutline"></ion-icon>
            Modifier
          </ion-button>
          <ion-button color="danger" @click="confirmerSuppression">
            <ion-icon slot="start" :icon="trashOutline"></ion-icon>
            Supprimer
          </ion-button>
        </template>
        <ion-button v-else expand="block" size="large" class="plein"
          :disabled="!produit.disponible || produit.stock <= 0"
          @click="router.push('/produit/' + produit.id + '/commander')">
          <ion-icon slot="start" :icon="bagAddOutline"></ion-icon>
          {{ produit.stock <= 0 ? 'Rupture de stock' : 'Commander' }}
        </ion-button>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref , computed} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonContent,
  IonFooter, IonIcon, IonSpinner, alertController, onIonViewWillEnter,
} from '@ionic/vue';
import { imageOutline, cubeOutline, createOutline, trashOutline, bagAddOutline , timeOutline, alertCircleOutline} from 'ionicons/icons';
import { role , utilisateur} from '@/services/session';
import {
  Produit, obtenirProduit, obtenirImages, supprimerProduit, formatAriary, messageErreurFirestore,
} from '@/services/produitService';

const route = useRoute();
const router = useRouter();
const idProduit = String(route.params.id);

const produit = ref<Produit | null>(null);
const images = ref<string[]>([]);
const indexImage = ref(0);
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

function surDefilement(event: Event) {
  const zone = event.target as HTMLElement;
  if (zone.clientWidth > 0) {
    indexImage.value = Math.round(zone.scrollLeft / zone.clientWidth);
  }
}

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


const estProprietaire = computed(() =>
  !!produit.value && !!utilisateur.value && produit.value.creePar === utilisateur.value.uid
);
const peutGerer = computed(() => role.value === 'admin' || estProprietaire.value);

// Bandeau d'état, visible seulement par le vendeur et l'admin
const statutInfo = computed(() => {
  if (!produit.value || !peutGerer.value) return null;
  const s = produit.value.statutPublication;
  if (s === 'en_attente') {
    return {
      classe: 'en_attente', icone: timeOutline,
      titre: 'En attente de validation',
      texte: "Cette publication n'est pas encore visible par les autres utilisateurs.",
    };
  }
  if (s === 'refusee') {
    return {
      classe: 'refusee', icone: alertCircleOutline,
      titre: 'Publication refusée',
      texte: produit.value.motifRefus || 'Modifie-la puis renvoie-la pour validation.',
    };
  }
  return null;
});
</script>

<style scoped src="../theme/pages/CommandesPage.css"></style>