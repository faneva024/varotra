<template>
  <ion-page>
    <ion-content :fullscreen="true" class="fond">
      <div class="page">
        <div class="hero">
          <div class="logo"><ion-icon :icon="storefrontOutline"></ion-icon></div>
          <h1>Varotra</h1>
          <p>Achète et loue en toute simplicité</p>
        </div>

        <div class="feuille">
          <h2>{{ modeInscription ? 'Créer un compte' : 'Bon retour !' }}</h2>
          <p class="sous">
            {{ modeInscription ? 'Remplis ces informations pour commencer.' : 'Connecte-toi pour continuer.' }}
          </p>

          <ion-input v-if="modeInscription" v-model="nom" fill="solid" placeholder="Nom complet"
            aria-label="Nom" class="champ">
            <ion-icon slot="start" :icon="personOutline"></ion-icon>
          </ion-input>

          <ion-input v-model="email" type="email" fill="solid" placeholder="Adresse email"
            aria-label="Email" class="champ">
            <ion-icon slot="start" :icon="mailOutline"></ion-icon>
          </ion-input>

          <ion-input v-model="motDePasse" :type="voirMotDePasse ? 'text' : 'password'" fill="solid"
            placeholder="Mot de passe" aria-label="Mot de passe" class="champ">
            <ion-icon slot="start" :icon="lockClosedOutline"></ion-icon>
            <ion-button slot="end" fill="clear" aria-label="Afficher ou masquer le mot de passe"
              @click="basculerMotDePasse">
              <ion-icon slot="icon-only" :icon="voirMotDePasse ? eyeOffOutline : eyeOutline"></ion-icon>
            </ion-button>
          </ion-input>

          <div class="erreur" v-if="erreur">{{ erreur }}</div>

          <ion-button expand="block" size="large" :disabled="chargement" @click="valider">
            {{ chargement ? 'Veuillez patienter...' : (modeInscription ? "S'inscrire" : 'Se connecter') }}
          </ion-button>

          <div class="separateur"><span>ou</span></div>

          <button class="btn-google" :disabled="chargement" @click="avecGoogle">
            <GoogleLogo :taille="20" />
            <span>Continuer avec Google</span>
          </button>

          <p class="bas">
            {{ modeInscription ? 'Tu as déjà un compte ?' : "Tu n'as pas encore de compte ?" }}
            <a class="lien" @click="changerMode">{{ modeInscription ? 'Se connecter' : "S'inscrire" }}</a>
          </p>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonInput, IonButton, IonIcon } from '@ionic/vue';
import {
  eyeOutline, eyeOffOutline, mailOutline, lockClosedOutline, personOutline, storefrontOutline,
} from 'ionicons/icons';
import GoogleLogo from '@/components/GoogleLogo.vue';
import { inscription, connexion, connexionGoogle, messageErreur } from '@/services/authService';

const router = useRouter();
const modeInscription = ref(false);
const nom = ref('');
const email = ref('');
const motDePasse = ref('');
const voirMotDePasse = ref(false);
const erreur = ref('');
const chargement = ref(false);

function basculerMotDePasse() {
  voirMotDePasse.value = !voirMotDePasse.value;
}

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

async function avecGoogle() {
  erreur.value = '';
  chargement.value = true;
  try {
    await connexionGoogle();
    router.replace('/home');
  } catch (e) {
    // Texte vide = l'utilisateur a simplement fermé la fenêtre Google
    erreur.value = messageErreur(e);
  }
  chargement.value = false;
}
</script>

<style scoped>
.fond { --background: #16a34a; }
.page { min-height: 100%; display: flex; flex-direction: column; }

.hero {
  color: #ffffff;
  text-align: center;
  padding: calc(env(safe-area-inset-top, 0px) + 48px) 24px 56px;
  background: linear-gradient(160deg, #16a34a 0%, #0f7a37 100%);
}
.logo {
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 38px;
}
.hero h1 { margin: 0; font-size: 30px; font-weight: 800; }
.hero p { margin: 6px 0 0; opacity: 0.9; }

.feuille {
  flex: 1;
  margin-top: -28px;
  padding: 28px 22px 32px;
  background: var(--ion-background-color);
  border-radius: 28px 28px 0 0;
  position: relative;
}
.feuille h2 { margin: 0; font-size: 22px; font-weight: 800; }
.sous { margin: 4px 0 20px; color: #6b7280; }

.champ {
  --background: #ffffff;
  --background-hover: #ffffff;
  --background-focused: #ffffff;
  --color:  #16a34a;
  --placeholder-color: #6b7280;
  --placeholder-opacity: 1;
  --highlight-color-focused: var(--ion-color-primary);
  --border-radius: 14px;
  --padding-start: 14px;
  min-height: 52px;
  margin-bottom: 14px;
  box-shadow: 0 1px 4px rgba(16, 24, 40, 0.08);
  border-radius: 14px;
}
.champ ion-icon { color:  #16a34a; margin-inline-end: 10px; }
.champ ion-button { --color: #6b7280; }
.erreur {
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fee2e2;
  color: #b91c1c;
  font-size: 14px;
}

.separateur { display: flex; align-items: center; gap: 12px; margin: 18px 0; color: #9ca3af; font-size: 13px; }
.separateur::before,
.separateur::after { content: ''; flex: 1; height: 1px; background: #e5e7eb; }

/* Bouton Google, selon la charte de Google : fond blanc, bordure grise, texte sombre */
.btn-google {
  width: 100%;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: #ffffff;
  color: #1f1f1f;
  border: 1px solid #747775;
  border-radius: 14px;
  font-family: Roboto, var(--ion-font-family);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
}
.btn-google:active { background: #f1f3f4; }
.btn-google:disabled { opacity: 0.6; }

.bas { text-align: center; margin: 22px 0 0; color: #6b7280; font-size: 14px; }
.lien { color: var(--ion-color-primary); font-weight: 700; cursor: pointer; }
</style>