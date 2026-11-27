<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <h1>{{ role === 'admin' ? 'Commandes' : 'Mes commandes' }}</h1>
        <div class="puces">
          <button v-for="f in filtres" :key="f.valeur" class="puce"
            :class="{ active: filtre === f.valeur }" @click="filtre = f.valeur">
            {{ f.titre }}
          </button>
        </div>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="centre" v-if="chargement"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
      <div class="erreur" v-if="erreur">{{ erreur }}</div>

      <div class="vide" v-if="!chargement && !erreur && commandesFiltrees.length === 0">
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
            <p class="meta" v-if="role === 'admin'">Client : {{ c.clientNom || c.clientEmail }}</p>
          </div>

          <span class="statut" :class="'st-' + c.statut">{{ libelleStatut(c.statut) }}</span>
        </div>

        <div class="bas">
          <span class="date">{{ c.creeLe.toLocaleDateString('fr-FR') }}</span>
          <strong class="total">{{ formatAriary(c.total) }}</strong>
        </div>

        <div class="actions" v-if="role === 'admin' && (c.statut === 'en_attente' || c.statut === 'validee')">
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
import { IonPage, IonHeader, IonContent, IonButton, IonIcon, IonSpinner } from '@ionic/vue';
import { receiptOutline, imageOutline } from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import { role } from '@/services/session';
import { formatAriary } from '@/services/produitService';
import {
  Commande, ecouterCommandes, changerStatut, libelleStatut, messageErreurCommande,
} from '@/services/commandeService';

const commandes = ref<Commande[]>([]);
const filtre = ref('tous');
const chargement = ref(true);
const erreur = ref('');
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
  arreter = ecouterCommandes(
    role.value === 'admin',
    (liste) => {
      commandes.value = liste;
      chargement.value = false;
    },
    (e) => {
      erreur.value = messageErreurCommande(e);
      chargement.value = false;
    }
  );
});

onUnmounted(() => {
  if (arreter) arreter();
});

async function changer(c: Commande, statut: string) {
  erreur.value = '';
  idEnCours.value = c.id;
  try {
    await changerStatut(c.id, statut);
  } catch (e) {
    erreur.value = messageErreurCommande(e);
  }
  idEnCours.value = '';
}
</script>

<style scoped>
.hero {
  background: linear-gradient(160deg, #16a34a 0%, #0f7a37 100%);
  color: #ffffff;
  padding: calc(env(safe-area-inset-top, 0px) + 18px) 18px 16px;
  border-radius: 0 0 28px 28px;
}
.hero h1 { margin: 0 0 14px; font-size: 24px; font-weight: 800; }
.puces { display: flex; gap: 8px; overflow-x: auto; }
.puce {
  border: 0;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  white-space: nowrap;
}
.puce.active { background: #ffffff; color: #16a34a; }

.centre { text-align: center; padding: 30px 0; }
.erreur { padding: 10px 12px; border-radius: 12px; background: #fee2e2; color: #b91c1c; font-size: 14px; margin-bottom: 12px; }
.vide { text-align: center; padding: 50px 0; color: #9ca3af; }
.vide ion-icon { font-size: 56px; }

.commande { background: #ffffff; border-radius: 18px; padding: 14px; margin-bottom: 14px; box-shadow: 0 2px 12px rgba(16, 24, 40, 0.08); }
.haut { display: flex; gap: 12px; align-items: flex-start; }
.vignette { width: 64px; height: 64px; border-radius: 12px; object-fit: cover; flex-shrink: 0; background: #e5e7eb; }
.vide-img { display: flex; align-items: center; justify-content: center; font-size: 28px; color: #9ca3af; }
.texte { flex: 1; min-width: 0; }
.texte h3 { margin: 0; font-size: 15px; font-weight: 700; }
.meta { margin: 3px 0 0; font-size: 13px; color: #6b7280; }

.statut { padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.st-en_attente { background: #fef3c7; color: #b45309; }
.st-validee { background: #dbeafe; color: #1d4ed8; }
.st-terminee { background: #dcfce7; color: #15803d; }
.st-refusee { background: #fee2e2; color: #b91c1c; }

.bas { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding-top: 10px; border-top: 1px solid #f0f2f1; }
.date { color: #9ca3af; font-size: 13px; }
.total { color: #16a34a; font-size: 17px; }
.actions { display: flex; gap: 8px; margin-top: 10px; }
</style>