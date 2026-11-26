<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Varotra</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="quitter">Déconnexion</ion-button>
        </ion-buttons>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment v-model="filtre">
          <ion-segment-button value="tous"><ion-label>Tous</ion-label></ion-segment-button>
          <ion-segment-button value="vente"><ion-label>Vente</ion-label></ion-segment-button>
          <ion-segment-button value="location"><ion-label>Location</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p class="info">{{ utilisateur?.email }} — {{ role }}</p>
      <p v-if="chargement">Chargement...</p>
      <ion-text color="danger" v-if="erreur"><p>{{ erreur }}</p></ion-text>
      <p v-if="!chargement && !erreur && produitsFiltres.length === 0">Aucun produit pour le moment.</p>

      <ion-card v-for="p in produitsFiltres" :key="p.id" button @click="ouvrir(p.id)">
        <img v-if="p.miniature" :src="p.miniature" class="miniature" />
        <ion-card-header>
          <ion-card-title>{{ p.titre }}</ion-card-title>
          <ion-card-subtitle>
            {{ formatAriary(p.prix) }}<span v-if="p.type === 'location'"> / jour</span>
          </ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          <ion-badge :color="p.type === 'vente' ? 'primary' : 'tertiary'">{{ p.type }}</ion-badge>
          <ion-badge color="medium" v-if="!p.disponible" class="espace">Indisponible</ion-badge>
        </ion-card-content>
      </ion-card>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end" v-if="role === 'admin'">
        <ion-fab-button @click="router.push('/produit/nouveau')">
          <ion-icon :icon="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent,
  IonSegment, IonSegmentButton, IonLabel, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonBadge, IonFab, IonFabButton, IonIcon, IonText,
} from '@ionic/vue';
import { add } from 'ionicons/icons';
import { utilisateur, role } from '@/services/session';
import { deconnexion } from '@/services/authService';
import { Produit, ecouterProduits, formatAriary, messageErreurFirestore } from '@/services/produitService';

const router = useRouter();
const produits = ref<Produit[]>([]);
const filtre = ref('tous');
const chargement = ref(true);
const erreur = ref('');
let arreter: (() => void) | null = null;

const produitsFiltres = computed(() => {
  if (filtre.value === 'tous') return produits.value;
  return produits.value.filter((p) => p.type === filtre.value);
});

onMounted(() => {
  arreter = ecouterProduits(
    (liste) => {
      produits.value = liste;
      chargement.value = false;
    },
    (e) => {
      erreur.value = messageErreurFirestore(e);
      chargement.value = false;
    }
  );
});

onUnmounted(() => {
  if (arreter) arreter();
});

function ouvrir(id: string) {
  router.push('/produit/' + id);
}

async function quitter() {
  await deconnexion();
  router.replace('/login');
}
</script>

<style scoped>
.info { color: var(--ion-color-medium); font-size: 13px; }
.miniature { width: 100%; height: 160px; object-fit: cover; }
.espace { margin-left: 6px; }
</style>