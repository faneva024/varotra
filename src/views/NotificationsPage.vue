<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <div class="ligne">
          <h1>Alertes</h1>
          <button class="tout-lire" :disabled="nbNonLues === 0" @click="toutLire">
            <ion-icon :icon="checkmarkDoneOutline"></ion-icon>
            Tout lire
          </button>
        </div>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="vide" v-if="notifications.length === 0">
        <ion-icon :icon="notificationsOffOutline"></ion-icon>
        <p>Aucune notification pour le moment.</p>
      </div>

      <article v-for="n in notifications" :key="n.id" class="notif" :class="{ nonlue: !n.lue }" @click="ouvrir(n)">
        <div class="pastille"><ion-icon :icon="n.lue ? notificationsOutline : notifications_"></ion-icon></div>
        <div class="texte">
          <h3>{{ n.titre }}</h3>
          <p class="message">{{ n.message }}</p>
          <p class="date">{{ n.creeLe.toLocaleString('fr-FR') }}</p>
        </div>
        <span class="point" v-if="!n.lue"></span>
      </article>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { IonPage, IonHeader, IonContent, IonIcon } from '@ionic/vue';
import {
  checkmarkDoneOutline, notificationsOffOutline, notificationsOutline,
  notifications as notifications_,
} from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import {
  Notif, notifications, nbNonLues, marquerLue, marquerToutesLues,
} from '@/services/notificationService';

const router = useRouter();

async function ouvrir(n: Notif) {
  await marquerLue(n.id);
  router.push('/commandes');
}

async function toutLire() {
  await marquerToutesLues();
}
</script>

<style scoped>
.hero {
  background: linear-gradient(160deg, #16a34a 0%, #0f7a37 100%);
  color: #ffffff;
  padding: calc(env(safe-area-inset-top, 0px) + 18px) 18px 22px;
  border-radius: 0 0 28px 28px;
}
.ligne { display: flex; justify-content: space-between; align-items: center; }
.hero h1 { margin: 0; font-size: 24px; font-weight: 800; }
.tout-lire {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 0;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}
.tout-lire:disabled { opacity: 0.5; }

.vide { text-align: center; padding: 60px 0; color: #9ca3af; }
.vide ion-icon { font-size: 56px; }

.notif {
  position: relative;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  background: #ffffff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 12px;
  box-shadow: 0 2px 10px rgba(16, 24, 40, 0.06);
  cursor: pointer;
}
.notif.nonlue { border-left: 4px solid #16a34a; }
.pastille {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #f3f4f6;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.nonlue .pastille { background: #dcfce7; color: #16a34a; }
.texte { flex: 1; min-width: 0; }
.texte h3 { margin: 0; font-size: 15px; font-weight: 600; }
.nonlue .texte h3 { font-weight: 800; }
.message { margin: 3px 0 0; color: #4b5563; font-size: 14px; }
.date { margin: 4px 0 0; color: #9ca3af; font-size: 12px; }
.point { width: 10px; height: 10px; border-radius: 50%; background: #16a34a; margin-top: 4px; }
</style>