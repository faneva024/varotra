<template>
  <ion-footer class="ion-no-border barre">
    <nav aria-label="Navigation principale">
      <button v-for="o in onglets" :key="o.chemin" class="onglet"
        :class="{ active: route.path === o.chemin }"
        :aria-current="route.path === o.chemin ? 'page' : undefined"
        @click="router.push(o.chemin)">
        <ion-icon :icon="o.icone" aria-hidden="true"></ion-icon>
        <span>{{ o.titre }}</span>
      </button>
    </nav>
  </ion-footer>
</template>

<script setup lang="ts">
import { IonFooter, IonIcon } from '@ionic/vue';
import { carSportOutline, heartOutline, receiptOutline, personOutline } from 'ionicons/icons';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

// Adaptez les chemins à ceux de votre router
const onglets = [
  { titre: 'Accueil', chemin: '/accueil', icone: carSportOutline },
  { titre: 'Favoris', chemin: '/favoris', icone: heartOutline },
  { titre: 'Commandes', chemin: '/commandes', icone: receiptOutline },
  { titre: 'Profil', chemin: '/profil', icone: personOutline },
];
</script>

<style scoped>
.barre { box-sizing: border-box; background: var(--toile); padding: 6px 14px calc(var(--ion-safe-area-bottom, 0px) + 10px); }
nav { display: flex; gap: 4px; padding: 6px; background: var(--encre); border-radius: 24px; }
.onglet {
  flex: 1; min-width: 0; height: 52px; border: 0; border-radius: 18px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  background: transparent; color: #aab1c0; font-size: 11px; font-weight: 600;
}
.onglet ion-icon { font-size: 21px; }
.onglet.active { background: var(--accent); color: var(--encre); font-weight: 800; }
</style>