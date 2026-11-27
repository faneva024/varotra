<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <h1>Ventes</h1>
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
import { Commande, ecouterCommandes, messageErreurCommande } from '@/services/commandeService';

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
  arreter = ecouterCommandes(
    true,
    (liste) => { commandes.value = liste; },
    (e) => { erreur.value = messageErreurCommande(e); }
  );
});

onUnmounted(() => {
  if (arreter) arreter();
});
</script>

<style scoped>
.hero {
  background: linear-gradient(160deg, #16a34a 0%, #0f7a37 100%);
  color: #ffffff;
  padding: calc(env(safe-area-inset-top, 0px) + 18px) 18px 22px;
  border-radius: 0 0 28px 28px;
}
.hero h1 { margin: 0; font-size: 24px; font-weight: 800; }
.hero p { margin: 4px 0 0; opacity: 0.85; font-size: 14px; }

.erreur { padding: 10px 12px; border-radius: 12px; background: #fee2e2; color: #b91c1c; font-size: 14px; margin-bottom: 12px; }

.stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px;
  border-radius: 18px;
  background: #16a34a;
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(22, 163, 74, 0.3);
}
.stat.location { background: #0d9488; box-shadow: 0 4px 14px rgba(13, 148, 136, 0.3); }
.stat .etiquette { font-size: 13px; opacity: 0.9; }
.stat strong { font-size: 19px; }
.stat small { opacity: 0.85; font-size: 12px; }

h2 { margin: 24px 0 10px; font-size: 17px; font-weight: 700; }
.vide { color: #9ca3af; }
.ligne {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: #ffffff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 10px;
  box-shadow: 0 2px 10px rgba(16, 24, 40, 0.06);
}
.texte h3 { margin: 0; font-size: 15px; font-weight: 700; }
.texte p { margin: 3px 0 0; font-size: 13px; color: #6b7280; }
.texte .date { color: #9ca3af; }
.total { color: #16a34a; font-size: 16px; white-space: nowrap; }
</style>