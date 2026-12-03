<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/home"></ion-back-button></ion-buttons>
        <ion-title>{{ idProduit ? 'Modifier la publication' : 'Nouvelle publication' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="contenu">
      <div class="page">

        <section class="carte">
          <h2>Informations</h2>
          <ion-input v-model="titre" label="Titre" label-placement="floating" fill="outline"
            class="champ"></ion-input>
          <ion-textarea v-model="description" label="Description" label-placement="floating"
            fill="outline" :rows="4" class="champ"></ion-textarea>
          <ion-select v-model="type" label="Type" label-placement="floating" fill="outline" class="champ">
            <ion-select-option value="vente">Vente</ion-select-option>
            <ion-select-option value="location">Location (prix par jour)</ion-select-option>
          </ion-select>
          <ion-select v-model="categorie" label="Catégorie" label-placement="floating"
            fill="outline" class="champ" interface="popover">
            <ion-select-option v-for="c in categories" :key="c.id" :value="c.id">{{ c.nom }}</ion-select-option>
          </ion-select>
        </section>

        <section class="carte">
          <h2>Prix et stock</h2>
          <div class="duo">
            <ion-input v-model="prix" type="number" label="Prix (Ar)" label-placement="floating"
              fill="outline" class="champ"></ion-input>
            <ion-input v-model="stock" type="number" label="Stock" label-placement="floating"
              fill="outline" class="champ"></ion-input>
          </div>
          <ion-checkbox class="dispo" label-placement="start" justify="space-between"
            :checked="disponible" @ionChange="disponible = $event.detail.checked">
            Disponible
          </ion-checkbox>
        </section>

        <section class="carte">
          <h2>Photos <span class="compteur">{{ images.length }}/{{ MAX_IMAGES }}</span></h2>
          <p class="aide">La première photo sert de miniature.</p>

          <div class="vignettes" v-if="images.length > 0">
            <div v-for="(img, i) in images" :key="i" class="vignette">
              <img :src="img" alt="" />
              <button type="button" class="retirer" aria-label="Retirer la photo" @click="retirerImage(i)">
                <ion-icon :icon="closeOutline"></ion-icon>
              </button>
              <span class="mini" v-if="i === 0">Miniature</span>
            </div>
          </div>

          <label class="ajout" :class="{ desactive: images.length >= MAX_IMAGES }">
            <input type="file" accept="image/*" multiple hidden
              :disabled="images.length >= MAX_IMAGES" @change="choisirImages" />
            <ion-icon :icon="imagesOutline"></ion-icon>
            <span>Ajouter des photos</span>
          </label>
        </section>

        <div class="erreur" v-if="erreur">{{ erreur }}</div>

        <div class="info">
          <ion-icon :icon="informationCircleOutline"></ion-icon>
          <span>Ta publication sera visible après validation par un administrateur.</span>
        </div>
      </div>
    </ion-content>

    <ion-footer class="ion-no-border">
      <div class="barre">
        <ion-button expand="block" size="large" :disabled="chargement" @click="enregistrer">
          {{ chargement ? 'Enregistrement...' : 'Enregistrer' }}
        </ion-button>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton,
  IonContent, IonFooter, IonIcon, IonInput, IonTextarea, IonSelect, IonSelectOption, IonCheckbox,
} from '@ionic/vue';
import { reduireImage, reduireDepuisSource } from '@/services/imageService';
import {
  Categorie, obtenirCategories, obtenirProduit, obtenirImages, creerProduit, modifierProduit, messageErreurFirestore,
} from '@/services/produitService';
import { closeOutline, imagesOutline, informationCircleOutline } from 'ionicons/icons';

import {role,utilisateur} from '@/services/session';

const categories = ref<Categorie[]>([]);

const MAX_IMAGES = 3;
const route = useRoute();
const router = useRouter();
// Vide si on crée un produit, rempli si on en modifie un
const idProduit = route.params.id ? String(route.params.id) : '';

const titre = ref('');
const description = ref('');
const type = ref('vente');
const categorie = ref('');
const prix = ref<string | number>('');
const stock = ref<string | number>('');
const disponible = ref(true);
const images = ref<string[]>([]);
const erreur = ref('');
const chargement = ref(false);

onMounted(async () => {
  if (idProduit !== '') chargement.value = true;
  try {
    categories.value = await obtenirCategories();
    if (idProduit === '') return;

    const p = await obtenirProduit(idProduit);
    if (!p) {
      erreur.value = 'Produit introuvable.';
    } else if (role.value !== 'admin' && p.creePar !== (utilisateur.value ? utilisateur.value.uid : '')) {
      erreur.value = "Tu ne peux modifier que tes propres publications.";
    } else {
      titre.value = p.titre;
      description.value = p.description;
      type.value = p.type;
      categorie.value = p.categorie;
      prix.value = p.prix;
      stock.value = p.stock;
      disponible.value = p.disponible;
      images.value = await obtenirImages(idProduit);
    }
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  } finally {
    chargement.value = false;
  }
});

async function choisirImages(event: Event) {
  const champ = event.target as HTMLInputElement;
  const fichiers = champ.files;
  if (!fichiers) return;
  erreur.value = '';
  for (let i = 0; i < fichiers.length; i++) {
    if (images.value.length >= MAX_IMAGES) {
      erreur.value = 'Maximum ' + MAX_IMAGES + ' images.';
      break;
    }
    try {
      const texte = await reduireImage(fichiers[i], 800, 0.7);
      images.value.push(texte);
    } catch (e) {
      erreur.value = "Une image n'a pas pu être lue.";
    }
  }
  champ.value = '';
}

function retirerImage(index: number) {
  images.value.splice(index, 1);
}

async function enregistrer() {
  erreur.value = '';

  if (titre.value.trim() === '') {
    erreur.value = 'Le titre est obligatoire.';
    return;
  }

  if (categorie.value === '') {          // AJOUT
    erreur.value = 'Choisis une catégorie.';
    return;
  }

  const prixTexte = String(prix.value).trim();
  const prixNombre = Number(prixTexte);
  if (prixTexte === '' || isNaN(prixNombre) || prixNombre < 0) {
    erreur.value = 'Le prix est invalide.';
    return;
  }

  const stockTexte = String(stock.value).trim();
  const stockNombre = Number(stockTexte);
  if (stockTexte === '' || isNaN(stockNombre) || stockNombre < 0 || Math.floor(stockNombre) !== stockNombre) {
    erreur.value = 'Le stock doit être un nombre entier (0 ou plus).';
    return;
  }

  if (images.value.length === 0) {
    erreur.value = 'Ajoute au moins une image.';
    return;
  }

  chargement.value = true;
  try {
    const miniature = await reduireDepuisSource(images.value[0], 240, 0.6);
    const donnees = {
      titre: titre.value.trim(),
      description: description.value.trim(),
      type: type.value,
      categorie: categorie.value,        // CORRIGÉ : .value
      prix: prixNombre,
      stock: stockNombre,
      disponible: disponible.value,
    };
    if (idProduit !== '') {
      await modifierProduit(idProduit, donnees, images.value, miniature);
      router.replace('/produit/' + idProduit);
    } else {
      const nouvelId = await creerProduit(donnees, images.value, miniature);
      router.replace('/produit/' + nouvelId);
    }
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  }
  chargement.value = false;
}
</script>

<style scoped src="../theme/pages/FormProduitPage.css"></style>