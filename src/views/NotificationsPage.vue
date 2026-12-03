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
import { role } from '@/services/session';

const router = useRouter();

async function ouvrir(n: Notif) {
  await marquerLue(n.id);
  if (n.type === 'publication') {
    router.push(role.value === 'admin'
      ? '/publications-a-valider'
      : '/produit/' + n.produitId);
    return;
  }
  router.push(n.type === 'commande-recue' ? '/ventes' : '/commandes');
}

async function toutLire() {
  await marquerToutesLues();
}
</script>

<style scoped src="../theme/pages/CommandesPage.css"></style>