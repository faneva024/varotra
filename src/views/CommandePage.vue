<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="'/produit/' + idProduit"></ion-back-button>
        </ion-buttons>
        <ion-title>Commander</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p v-if="chargement">Chargement...</p>
      <ion-text color="danger" v-if="erreur"><p>{{ erreur }}</p></ion-text>

      <div v-if="produit">
        <h2>{{ produit.titre }}</h2>
        <p>
          {{ formatAriary(produit.prix) }}<span v-if="estLocation"> / jour</span>
          — stock : {{ produit.stock }}
        </p>

        <ion-input v-model="quantite" type="number" label="Quantité" label-placement="floating"
          fill="outline" class="champ"></ion-input>

        <div v-if="estLocation">
          <ion-input v-model="dateDebut" type="date" label="Du" label-placement="stacked"
            fill="outline" class="champ"></ion-input>
          <ion-input v-model="dateFin" type="date" label="Au (inclus)" label-placement="stacked"
            fill="outline" class="champ"></ion-input>
          <p v-if="nbJours > 0">Durée : {{ nbJours }} jour(s)</p>
        </div>

        <h3>Total : {{ formatAriary(total) }}</h3>
        <ion-button expand="block" :disabled="envoi" @click="envoyer">
          {{ envoi ? 'Envoi...' : 'Envoyer la commande' }}
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton,
  IonContent, IonInput, IonText,
} from '@ionic/vue';
import { Produit, obtenirProduit, formatAriary, messageErreurFirestore } from '@/services/produitService';
import {
  creerCommande, calculerNbJours, dateDuJour, messageErreurCommande,
} from '@/services/commandeService';
import { utilisateur } from '@/services/session';

const route = useRoute();
const router = useRouter();
const idProduit = String(route.params.id);

const produit = ref<Produit | null>(null);
const quantite = ref<string | number>(1);
const dateDebut = ref('');
const dateFin = ref('');
const chargement = ref(true);
const envoi = ref(false);
const erreur = ref('');

const estLocation = computed(() => produit.value !== null && produit.value.type === 'location');
const nbJours = computed(() => calculerNbJours(dateDebut.value, dateFin.value));
const total = computed(() => {
  if (!produit.value) return 0;
  const q = Number(quantite.value);
  if (isNaN(q) || q < 1) return 0;
  if (estLocation.value) return produit.value.prix * q * nbJours.value;
  return produit.value.prix * q;
});

onMounted(async () => {
  try {
    produit.value = await obtenirProduit(idProduit);
    if (!produit.value) {
      erreur.value = 'Produit introuvable.';
    } else if (produit.value.statutPublication !== 'publiee') {
      erreur.value = "Ce produit n'est pas encore disponible.";
      produit.value = null;
    } else if (utilisateur.value && produit.value.creePar === utilisateur.value.uid) {
      erreur.value = 'Vous êtes propriétaire de ce produit et ne pouvez pas le commander.';
      produit.value = null;
    }
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  }
  chargement.value = false;
});

async function envoyer() {
  erreur.value = '';
  if (!produit.value) return;
  const q = Number(quantite.value);
  if (isNaN(q) || q < 1 || Math.floor(q) !== q) {
    erreur.value = 'La quantité doit être un nombre entier (1 ou plus).';
    return;
  }
  if (q > produit.value.stock) {
    erreur.value = 'Quantité supérieure au stock (' + produit.value.stock + ').';
    return;
  }
  let jours = 1;
  if (estLocation.value) {
    jours = nbJours.value;
    if (jours < 1) {
      erreur.value = 'Choisis des dates valides (la fin ne peut pas précéder le début).';
      return;
    }
    if (dateDebut.value < dateDuJour()) {
      erreur.value = 'La date de début ne peut pas être dans le passé.';
      return;
    }
  }
  envoi.value = true;
  try {
    await creerCommande(produit.value, q, dateDebut.value, dateFin.value, jours);
    router.replace('/commandes');
  } catch (e) {
    erreur.value = messageErreurCommande(e);
  }
  envoi.value = false;
}
</script>

<style scoped src="../theme/pages/CommandesPage.css"></style>