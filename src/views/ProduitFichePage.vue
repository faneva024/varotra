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
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonContent,
  IonFooter, IonIcon, IonSpinner, alertController, onIonViewWillEnter,
} from '@ionic/vue';
import { imageOutline, cubeOutline, createOutline, trashOutline, bagAddOutline } from 'ionicons/icons';
import { role } from '@/services/session';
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
</script>

<style scoped>
.transparente { --background: transparent; --ion-toolbar-background: transparent; }
ion-back-button {
  --background: rgba(0, 0, 0, 0.35);
  --color: #ffffff;
  --border-radius: 50%;
  --padding-start: 10px;
  --padding-end: 10px;
}

.centre { text-align: center; padding: 120px 0; }
.erreur { margin: 90px 16px 0; padding: 10px 12px; border-radius: 12px; background: #fee2e2; color: #b91c1c; }

.galerie-zone { position: relative; }
.galerie { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; height: 340px; background: #e5e7eb; }
.galerie img { flex: 0 0 100%; width: 100%; height: 100%; object-fit: cover; scroll-snap-align: start; }
.sans-photo { flex: 0 0 100%; display: flex; align-items: center; justify-content: center; font-size: 64px; color: #9ca3af; }
.points { position: absolute; left: 0; right: 0; bottom: 38px; display: flex; justify-content: center; gap: 6px; }
.point { width: 7px; height: 7px; border-radius: 50%; background: rgba(255, 255, 255, 0.6); }
.point.actif { width: 20px; border-radius: 4px; background: #ffffff; }

.feuille {
  margin-top: -24px;
  padding: 22px 20px 30px;
  background: var(--ion-background-color);
  border-radius: 24px 24px 0 0;
  position: relative;
}
.badges { display: flex; gap: 8px; }
.etiquette { padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #ffffff; }
.etiquette.vente { background: #16a34a; }
.etiquette.location { background: #0d9488; }
.etiquette.indispo { background: #6b7280; }
.feuille h1 { margin: 12px 0 4px; font-size: 24px; font-weight: 800; }
.prix { margin: 0; color: #16a34a; font-size: 26px; font-weight: 800; }
.prix small { color: #6b7280; font-size: 14px; font-weight: 500; }
.stock { display: flex; align-items: center; gap: 6px; margin-top: 12px; color: #6b7280; }
.feuille h2 { margin: 22px 0 6px; font-size: 16px; font-weight: 700; }
.description { margin: 0; color: #4b5563; line-height: 1.55; white-space: pre-line; }

.actions {
  display: flex;
  gap: 10px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: #ffffff;
  border-radius: 20px 20px 0 0;
  box-shadow: 0 -4px 16px rgba(16, 24, 40, 0.08);
}
.actions ion-button { flex: 1; margin: 0; }
.actions .plein { width: 100%; }
</style>