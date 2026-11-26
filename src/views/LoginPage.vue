<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="conteneur">
        <h1>Varotra</h1>
        <p>{{ modeInscription ? 'Créer un compte' : 'Connexion' }}</p>

        <ion-input v-if="modeInscription" v-model="nom" label="Nom"
          label-placement="floating" fill="outline" class="champ"></ion-input>
        <ion-input v-model="email" type="email" label="Email"
          label-placement="floating" fill="outline" class="champ"></ion-input>
        <ion-input v-model="motDePasse" type="password" label="Mot de passe"
          label-placement="floating" fill="outline" class="champ"></ion-input>

        <ion-text color="danger" v-if="erreur"><p>{{ erreur }}</p></ion-text>

        <ion-button expand="block" :disabled="chargement" @click="valider">
          {{ modeInscription ? "S'inscrire" : 'Se connecter' }}
        </ion-button>
        <ion-button expand="block" fill="clear" @click="changerMode">
          {{ modeInscription ? "J'ai déjà un compte" : 'Créer un compte' }}
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonInput, IonButton, IonText } from '@ionic/vue';
import { inscription, connexion, messageErreur } from '@/services/authService';

const router = useRouter();
const modeInscription = ref(false);
const nom = ref('');
const email = ref('');
const motDePasse = ref('');
const erreur = ref('');
const chargement = ref(false);

function changerMode() {
  modeInscription.value = !modeInscription.value;
  erreur.value = '';
}

async function valider() {
  erreur.value = '';
  if (email.value === '' || motDePasse.value === '') {
    erreur.value = 'Remplis tous les champs.';
    return;
  }
  if (modeInscription.value && nom.value === '') {
    erreur.value = 'Le nom est obligatoire.';
    return;
  }
  chargement.value = true;
  try {
    if (modeInscription.value) {
      await inscription(nom.value, email.value, motDePasse.value);
    } else {
      await connexion(email.value, motDePasse.value);
    }
    router.replace('/home');
  } catch (e) {
    erreur.value = messageErreur(e);
  }
  chargement.value = false;
}
</script>

<style scoped>
.conteneur { max-width: 400px; margin: 40px auto; }
.champ { margin-bottom: 16px; }
</style>