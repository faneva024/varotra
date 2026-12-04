<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <h1>{{ mode === 'ventes' ? 'Mes ventes' : 'Mes commandes' }}</h1>
        <div class="puces">
          <button v-for="f in filtres" :key="f.valeur" class="puce"
            :class="{ active: filtre === f.valeur }" @click="filtre = f.valeur">
            {{ f.titre }}
          </button>
        </div>
        <ion-button v-if="mode === 'ventes'" class="statistiques" fill="clear"
          @click="router.push('/statistiques')">
          Voir mes statistiques
        </ion-button>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="centre" v-if="chargement"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
      <div class="erreur" v-if="erreurLecture">{{ erreurLecture }}</div>
      <div class="erreur" v-if="erreurAction">{{ erreurAction }}</div>

      <div class="vide" v-if="!chargement && !erreurLecture && !erreurAction && commandesFiltrees.length === 0">
        <ion-icon :icon="receiptOutline"></ion-icon>
        <p>Aucune commande.</p>
      </div>

      <article v-for="c in commandesFiltrees" :key="c.id" class="commande">
        <div class="haut">
          <img v-if="c.miniature" :src="c.miniature" class="vignette" :alt="c.produitTitre" />
          <div v-else class="vignette vide-img"><ion-icon :icon="imageOutline"></ion-icon></div>

          <div class="texte">
            <h3>{{ c.produitTitre }}</h3>
            <p class="meta">
              {{ c.type === 'vente' ? 'Achat' : 'Location' }} · {{ c.quantite }} × {{ formatAriary(c.prixUnitaire) }}
            </p>
            <p class="meta" v-if="c.type === 'location'">
              Du {{ c.dateDebut }} au {{ c.dateFin }} ({{ c.nbJours }} jour(s))
            </p>
           <p class="meta" v-if="mode === 'ventes'">Client : {{ c.clientNom || c.clientEmail }}</p>
          </div>

          <span class="statut" :class="'st-' + c.statut">{{ libelleStatut(c.statut) }}</span>
        </div>

        <div class="bas">
          <span class="date">{{ c.creeLe.toLocaleDateString('fr-FR') }}</span>
          <strong class="total">{{ formatAriary(c.total) }}</strong>
        </div>

        <div class="actions" v-if="mode === 'ventes' && (c.statut === 'en_attente' || c.statut === 'validee')">
          <template v-if="c.statut === 'en_attente'">
            <ion-button size="small" :disabled="idEnCours === c.id" @click="changer(c, 'validee')">Valider</ion-button>
            <ion-button size="small" color="danger" fill="outline" :disabled="idEnCours === c.id"
              @click="changer(c, 'refusee')">Refuser</ion-button>
          </template>
          <ion-button v-if="c.statut === 'validee'" size="small" :disabled="idEnCours === c.id"
            @click="changer(c, 'terminee')">
            {{ c.type === 'location' ? 'Marquer rendu' : 'Marquer livré' }}
          </ion-button>
        </div>
      </article>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonHeader, IonContent, IonButton, IonIcon, IonSpinner } from '@ionic/vue';
import { receiptOutline, imageOutline } from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import { utilisateur } from '@/services/session';
import { formatAriary } from '@/services/produitService';
import {
  Commande, ecouterCommandes, changerStatut, libelleStatut, messageErreurCommande,
  messageErreurLectureCommandes,
} from '@/services/commandeService';

const route = useRoute();
const router = useRouter();
// /ventes : commandes reçues en tant que vendeur ; /commandes : mes achats
const mode: 'ventes' | 'achats' = route.path.startsWith('/ventes') || route.path.startsWith('/commandes-recues')
  ? 'ventes'
  : 'achats';
const commandes = ref<Commande[]>([]);
const filtre = ref('tous');
const chargement = ref(true);
const erreurLecture = ref('');
const erreurAction = ref('');
const idEnCours = ref('');
let arreter: (() => void) | null = null;

const filtres = [
  { valeur: 'tous', titre: 'Toutes' },
  { valeur: 'en_attente', titre: 'En attente' },
  { valeur: 'validee', titre: 'Validées' },
  { valeur: 'terminee', titre: 'Terminées' },
  { valeur: 'refusee', titre: 'Refusées' },
];

const commandesFiltrees = computed(() => {
  if (filtre.value === 'tous') return commandes.value;
  return commandes.value.filter((c) => c.statut === filtre.value);
});

onMounted(() => {
  const uid = utilisateur.value ? utilisateur.value.uid : '';
  arreter = ecouterCommandes(
    mode,
    uid,
    (liste) => {
      commandes.value = liste;
      erreurLecture.value = '';
      chargement.value = false;
    },
    (e) => {
      erreurLecture.value = messageErreurLectureCommandes(e);
      chargement.value = false;
    }
  );
});

onUnmounted(() => {
  if (arreter) arreter();
});

async function changer(c: Commande, statut: string) {
  erreurAction.value = '';
  idEnCours.value = c.id;
  try {
    await changerStatut(c.id, statut);
  } catch (e) {
    erreurAction.value = messageErreurCommande(e);
  }
  idEnCours.value = '';
}
</script>

<style scoped src="../theme/pages/CommandesPage.css"></style>