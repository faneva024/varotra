<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { utilisateur, role } from '@/services/session';
import { demarrerNotifications, arreterNotifications } from '@/services/notificationService';

// Écoute les notifications dès qu'on est connecté et que le rôle est connu.
// Arrête l'écoute à la déconnexion.
watch(
  [utilisateur, role],
  () => {
    if (utilisateur.value && role.value !== '') {
      demarrerNotifications(role.value === 'admin', utilisateur.value.uid);
    } else {
      arreterNotifications();
    }
  },
  { immediate: true }
);
</script>