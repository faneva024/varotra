<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <h1>Statistiques de vente</h1>
        <p>Bilan des commandes terminées</p>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="erreur" v-if="erreur">{{ erreur }}</div>

      <div class="stats">
        <div class="stat">
          <span class="etiquette">Ventes</span>
          <strong>{{ formatAriary(totalVentes) }}</strong>
          <small>{{ ventes.length }} vente(s) · {{ nbArticles }} article(s)</small>
        </div>
        <div class="stat location">
          <span class="etiquette">Locations</span>
          <strong>{{ formatAriary(totalLocations) }}</strong>
          <small>{{ locations.length }} location(s)</small>
        </div>
      </div>

      <h2>Détail des ventes</h2>
      <p class="vide" v-if="ventes.length === 0">Aucune vente terminée pour le moment.</p>

      <article v-for="c in ventes" :key="c.id" class="ligne">
        <div class="texte">
          <h3>{{ c.produitTitre }}</h3>
          <p>{{ c.quantite }} × {{ formatAriary(c.prixUnitaire) }} · {{ c.clientNom || c.clientEmail }}</p>
          <p class="date">{{ c.creeLe.toLocaleDateString('fr-FR') }}</p>
        </div>
        <strong class="total">{{ formatAriary(c.total) }}</strong>
      </article>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { IonPage, IonHeader, IonContent } from '@ionic/vue';
import BarreNavigation from '@/components/BarreNavigation.vue';
import { formatAriary } from '@/services/produitService';
import { Commande, ecouterCommandes, messageErreurLectureCommandes } from '@/services/commandeService';
import { utilisateur } from '@/services/session'; 

const commandes = ref<Commande[]>([]);
const erreur = ref('');
let arreter: (() => void) | null = null;

const ventes = computed(() => commandes.value.filter((c) => c.type === 'vente' && c.statut === 'terminee'));
const locations = computed(() => commandes.value.filter((c) => c.type === 'location' && c.statut === 'terminee'));

const totalVentes = computed(() => {
  let somme = 0;
  for (let i = 0; i < ventes.value.length; i++) somme = somme + ventes.value[i].total;
  return somme;
});
const nbArticles = computed(() => {
  let somme = 0;
  for (let i = 0; i < ventes.value.length; i++) somme = somme + ventes.value[i].quantite;
  return somme;
});
const totalLocations = computed(() => {
  let somme = 0;
  for (let i = 0; i < locations.value.length; i++) somme = somme + locations.value[i].total;
  return somme;
});

onMounted(() => {
  const uid = utilisateur.value ? utilisateur.value.uid : '';
  arreter = ecouterCommandes(
    'ventes',
    uid,
    (liste) => {
      commandes.value = liste;
      erreur.value = '';
    },
    (e) => { erreur.value = messageErreurLectureCommandes(e); }
  );
});

onUnmounted(() => {
  if (arreter) arreter();
});
</script>

<style scoped src="../theme/pages/CommandesPage.css"></style>