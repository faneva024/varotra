<template>
  <ion-footer class="ion-no-border">
    <nav class="barre">
      <button v-for="o in onglets" :key="o.chemin" class="onglet"
        :class="{ actif: estActif(o.chemin) }" @click="aller(o.chemin)">
        <span class="icone">
          <ion-icon :icon="estActif(o.chemin) ? o.iconePleine : o.icone"></ion-icon>
          <span v-if="o.chemin === '/notifications' && nbNonLues > 0" class="pastille">
            {{ nbNonLues > 9 ? '9+' : nbNonLues }}
          </span>
        </span>
        <span class="texte">{{ o.titre }}</span>
      </button>
    </nav>
  </ion-footer>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { IonFooter, IonIcon, useIonRouter } from '@ionic/vue';
import {
  home, homeOutline,
  receipt, receiptOutline,
  notifications as notificationsPleine, notificationsOutline,
  statsChart, statsChartOutline, timeOutline,
} from 'ionicons/icons';
import { role } from '@/services/session';
import { nbNonLues } from '@/services/notificationService';

const route = useRoute();
const ionRouter = useIonRouter();

const onglets = computed(() => {
  const liste = [
    { chemin: '/home', titre: 'Accueil', icone: homeOutline, iconePleine: home },
    { chemin: '/notifications', titre: 'Alertes', icone: notificationsOutline, iconePleine: notificationsPleine },
  ];
  if (role.value === 'client') {
    liste.splice(1, 0, { chemin: '/commandes', titre: 'Achats', icone: receiptOutline, iconePleine: receipt });
    liste.push({ chemin: '/ventes', titre: 'Ventes', icone: statsChartOutline, iconePleine: statsChart });
  } else if (role.value === 'admin') {
    liste.push({
      chemin: '/publications-a-valider',
      titre: 'À valider',
      icone: timeOutline,
      iconePleine: timeOutline,
    });
  }
  return liste;
});

function estActif(chemin: string): boolean {
  return route.path === chemin || (chemin === '/ventes' && route.path === '/statistiques');
}

function aller(chemin: string) {
  if (route.path !== chemin) {
    ionRouter.navigate(chemin, 'root', 'replace');
  }
}
</script>

<style scoped>
.barre {
  display: flex;
  background: #ffffff;
  border-radius: 20px 20px 0 0;
  box-shadow: 0 -4px 16px rgba(16, 24, 40, 0.08);
  padding: 8px 8px calc(8px + env(safe-area-inset-bottom, 0px));
}
.onglet {
  flex: 1;
  background: none;
  border: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #9ca3af;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 0;
  cursor: pointer;
}
.onglet.actif { color: var(--ion-color-primary); }
.icone {
  position: relative;
  display: flex;
  font-size: 24px;
  padding: 4px 18px;
  border-radius: 16px;
}
.onglet.actif .icone { background: rgba(22, 163, 74, 0.12); }
.pastille {
  position: absolute;
  top: 0;
  right: 8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: #ef4444;
  color: #ffffff;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>