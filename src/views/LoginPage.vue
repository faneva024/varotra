<template>
  <ion-page>
    <ion-content :fullscreen="true" class="fond">
      <div class="page">
        <div class="hero">
          <div class="marque">
            <div class="logo"><ion-icon :icon="storefrontOutline"></ion-icon></div>
            <span>Varotra</span>
          </div>
          <h1>Votre prochaine voiture est <em>ici.</em></h1>
          <p>Achetez ou louez en toute simplicité.</p>
          <div class="route" aria-hidden="true"></div>
        </div>

        <div class="feuille">
          <h2>{{ modeInscription ? 'Créer un compte' : 'Bon retour !' }}</h2>
          <p class="sous">
            {{ modeInscription ? 'Remplissez ces informations pour commencer.' : 'Connectez-vous pour continuer.' }}
          </p>

          <ion-input v-if="modeInscription" v-model="nom" mode="md" fill="outline" placeholder="Nom complet"
            aria-label="Nom" class="champ">
            <ion-icon slot="start" :icon="personOutline" aria-hidden="true"></ion-icon>
          </ion-input>

          <ion-input v-model="email" type="email" mode="md" fill="outline" placeholder="Adresse email"
            aria-label="Email" class="champ">
            <ion-icon slot="start" :icon="mailOutline" aria-hidden="true"></ion-icon>
          </ion-input>

          <ion-input v-model="motDePasse" :type="voirMotDePasse ? 'text' : 'password'" mode="md" fill="outline"
            placeholder="Mot de passe" aria-label="Mot de passe" class="champ">
            <ion-icon slot="start" :icon="lockClosedOutline" aria-hidden="true"></ion-icon>
            <ion-button slot="end" fill="clear" aria-label="Afficher ou masquer le mot de passe"
              @click="basculerMotDePasse">
              <ion-icon slot="icon-only" :icon="voirMotDePasse ? eyeOffOutline : eyeOutline"></ion-icon>
            </ion-button>
          </ion-input>

          <div class="erreur" v-if="erreur" role="alert">{{ erreur }}</div>

          <ion-button class="principal" expand="block" :disabled="chargement" @click="valider">
            {{ chargement ? 'Veuillez patienter...' : (modeInscription ? "S'inscrire" : 'Se connecter') }}
          </ion-button>

          <div class="separateur"><span>ou</span></div>

          <button class="btn-google" :disabled="chargement" @click="avecGoogle">
            <GoogleLogo :taille="20" />
            <span>Continuer avec Google</span>
          </button>

          <p class="bas">
            {{ modeInscription ? 'Vous avez déjà un compte ?' : "Pas encore de compte ?" }}
            <a class="lien" href="#" @click.prevent="changerMode">{{ modeInscription ? 'Se connecter' : "S'inscrire" }}</a>
          </p>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.fond { --background: var(--encre); }
.page { min-height: 100%; display: flex; flex-direction: column; }

.hero {
  color: #fff;
  padding: calc(var(--ion-safe-area-top, 0px) + 24px) 24px 28px;
}
.marque { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 18px; }
.logo {
  width: 42px; height: 42px; border-radius: 14px;
  display: grid; place-items: center;
  background: var(--accent); color: var(--encre); font-size: 22px;
}
.hero h1 { margin: 30px 0 10px; font-size: 34px; line-height: 1.12; font-weight: 800; letter-spacing: -1px; max-width: 330px; }
.hero em { font-style: normal; color: var(--accent); }
.hero p { margin: 0; color: #aab1c0; font-size: 15px; }
.route {
  height: 3px; margin-top: 24px;
  background: repeating-linear-gradient(90deg, var(--accent) 0 28px, transparent 28px 44px);
  mask-image: linear-gradient(90deg, #000, transparent);
}

.feuille {
  flex: 1;
  background: var(--surface);
  border-radius: 32px 32px 0 0;
  padding: 28px 24px calc(var(--ion-safe-area-bottom, 0px) + 24px);
}
.feuille h2 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -.5px; }
.sous { margin: 6px 0 22px; color: var(--gris); font-size: 14px; }

.fond ion-input.champ {
  --background: var(--toile);
  --border-color: transparent;
  --border-radius: 16px;
  --border-width: 1.5px;
  --highlight-color-focused: var(--encre);
  --padding-start: 16px;
  --padding-end: 8px;
  min-height: 56px;
  margin-bottom: 14px;
}
.champ > ion-icon[slot='start'] { color: var(--gris); font-size: 20px; margin-inline-end: 12px; }
.champ ion-button { --color: var(--gris); }

.principal {
  --background: var(--accent);
  --background-activated: #b4db45;
  --background-hover: #bde54d;
  --color: var(--encre);
  --border-radius: 16px;
  --box-shadow: none;
  height: 56px; margin: 6px 0 0;
  font-weight: 800; font-size: 16px; text-transform: none; letter-spacing: 0;
}

.separateur { display: flex; align-items: center; gap: 12px; margin: 20px 0; color: var(--gris); font-size: 13px; }
.separateur::before, .separateur::after { content: ''; flex: 1; height: 1px; background: var(--bord); }

.btn-google {
  width: 100%; height: 54px;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  background: var(--surface); color: var(--texte);
  border: 1.5px solid var(--bord); border-radius: 16px;
  font-size: 15px; font-weight: 700;
}
.bas { text-align: center; margin: 22px 0 0; font-size: 14px; color: var(--gris); }
.lien { color: var(--texte); font-weight: 800; text-decoration: underline; text-decoration-color: var(--accent); text-decoration-thickness: 3px; text-underline-offset: 4px; }
</style>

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

