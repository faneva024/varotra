<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <div class="hero">
        <div class="ligne">
          <div>
            <p class="bonjour">Bonjour,</p>
            <h1>{{ prenom }}</h1>
            <span class="role" v-if="role === 'admin'">Administrateur</span>
          </div>
          <button class="rond" aria-label="Déconnexion" @click="quitter">
            <ion-icon :icon="logOutOutline"></ion-icon>
          </button>
        </div>

        <label class="recherche">
          <ion-icon :icon="searchOutline" aria-hidden="true"></ion-icon>
          <input v-model="recherche" type="search" placeholder="Rechercher une voiture" aria-label="Rechercher une voiture" />
        </label>

        <div class="segments">
          <button v-for="f in filtres" :key="f.valeur" class="segment"
            :class="{ active: filtre === f.valeur }" @click="filtre = f.valeur">
            {{ f.titre }}
          </button>
        </div>
      </div>
    </ion-header>

    <ion-content>
      <div class="puces">
        <button class="puce" :class="{ active: categorieChoisie === '' }" @click="categorieChoisie = ''">
          Toutes catégories
        </button>
        <button v-for="c in categories" :key="c.id" class="puce"
          :class="{ active: categorieChoisie === c.id }" @click="categorieChoisie = c.id">
          {{ c.nom }}
        </button>
      </div>

      <div class="corps" :class="{ vendeur: role === 'client' }">
        <div class="centre" v-if="chargement"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
        <div class="erreur" v-if="erreur" role="alert">{{ erreur }}</div>

        <div class="vide" v-if="!chargement && !erreur && produitsFiltres.length === 0">
          <ion-icon :icon="bagHandleOutline"></ion-icon>
          <p>{{ filtre === 'favoris' ? 'Aucun favori pour le moment.' : 'Aucune voiture trouvée.' }}</p>
        </div>

        <div class="grille">
          <article v-for="p in produitsFiltres" :key="p.id" class="carte" tabindex="0"
            @click="ouvrir(p.id)" @keyup.enter="ouvrir(p.id)">
            <div class="photo">
              <img v-if="p.miniature" :src="p.miniature" :alt="p.titre" loading="lazy" />
              <div v-else class="sans-photo"><ion-icon :icon="imageOutline"></ion-icon></div>
              <span class="etiquette" :class="p.type">{{ p.type === 'vente' ? 'Vente' : 'Location' }}</span>
              <span class="rupture" v-if="!p.disponible || p.stock <= 0">Indisponible</span>
              <button v-if="utilisateur" type="button" class="favori"
                :class="{ actif: favorisIds.includes(p.id) }"
                :aria-label="favorisIds.includes(p.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'"
                :aria-pressed="favorisIds.includes(p.id)"
                :disabled="idFavoriEnCours === p.id"
                @click.stop="basculerFavori(p.id)" @keyup.enter.stop="$event.stopPropagation()">
                <ion-icon :icon="favorisIds.includes(p.id) ? heart : heartOutline" aria-hidden="true"></ion-icon>
              </button>
            </div>
            <div class="infos">
              <h3>{{ p.titre }}</h3>
              <p class="stock" :class="{ epuise: p.stock <= 0 }">
                {{ p.stock > 0 ? p.stock + ' en stock' : 'Rupture de stock' }}
              </p>
              <p class="prix">{{ formatAriary(p.prix) }}<small v-if="p.type === 'location'"> / jour</small></p>
            </div>
          </article>
        </div>
      </div>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end" v-if="role === 'client'">
        <ion-fab-button aria-label="Ajouter un produit" @click="router.push('/produit/nouveau')">
          <ion-icon :icon="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<style scoped>
.hero {
  background: var(--encre); color: #fff;
  padding: calc(var(--ion-safe-area-top, 0px) + 18px) 20px 18px;
  border-radius: 0 0 30px 30px;
}
.ligne { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.bonjour { margin: 0; color: #aab1c0; font-size: 13px; }
.hero h1 { display: inline-block; margin: 2px 10px 0 0; font-size: 26px; font-weight: 800; letter-spacing: -.5px; }
.role {
  display: inline-block; vertical-align: 4px;
  background: var(--accent); color: var(--encre);
  border-radius: 99px; padding: 3px 10px; font-size: 11px; font-weight: 800;
}
.rond {
  width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%;
  display: grid; place-items: center;
  background: var(--encre-2); color: #fff; font-size: 20px;
}
.recherche {
  display: flex; align-items: center; gap: 10px;
  margin: 16px 0 12px; padding: 0 16px; height: 52px;
  background: var(--surface); color: var(--gris); border-radius: 16px; font-size: 20px;
}
.recherche:focus-within { box-shadow: 0 0 0 3px var(--accent); }
.recherche input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--texte); font: 500 15px var(--ion-font-family); }

.segments { display: flex; gap: 4px; padding: 4px; background: var(--encre-2); border-radius: 16px; }
.segment { flex: 1; height: 40px; border: 0; border-radius: 12px; background: transparent; color: #c3c9d6; font-size: 14px; font-weight: 700; }
.segment.active { background: var(--accent); color: var(--encre); }

.puces { display: flex; gap: 8px; overflow-x: auto; padding: 16px 20px 4px; scrollbar-width: none; }
.puces::-webkit-scrollbar { display: none; }
.puce {
  flex: none; padding: 10px 16px; border-radius: 99px;
  background: var(--surface); color: var(--texte);
  border: 1.5px solid var(--bord); font-size: 13px; font-weight: 600;
}
.puce.active { background: var(--encre); border-color: var(--encre); color: #fff; }

.corps { padding: 14px 20px 24px; }
.corps.vendeur { padding-bottom: 96px; }
.centre { display: flex; justify-content: center; padding: 40px 0; }
.vide { text-align: center; padding: 56px 0; color: var(--gris); }
.vide ion-icon { font-size: 52px; }

.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
.carte { background: var(--surface); border-radius: var(--rayon); padding: 8px; box-shadow: var(--ombre); cursor: pointer; transition: transform .15s; }
.carte:active { transform: scale(.98); }
.carte:focus-visible { outline: 3px solid #5b7cfa; }

.photo { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 16px; background: #e7e9e4; }
.photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sans-photo { height: 100%; display: grid; place-items: center; font-size: 44px; color: #9aa09a; }
.etiquette, .rupture { position: absolute; border-radius: 99px; padding: 6px 12px; font-size: 12px; font-weight: 800; }
.etiquette { top: 12px; left: 12px; }
.etiquette.vente { background: var(--encre); color: #fff; }
.etiquette.location { background: var(--accent); color: var(--encre); }
.rupture { right: 12px; bottom: 12px; background: #fff; color: var(--danger); }
.favori {
  position: absolute; top: 12px; right: 12px; z-index: 1;
  width: 40px; height: 40px; display: grid; place-items: center;
  border: 0; border-radius: 50%; background: rgba(16, 19, 26, 0.62);
  color: #fff; font-size: 21px; cursor: pointer;
}
.favori.actif { color: #ef4444; }
.favori:disabled { opacity: .6; cursor: default; }

.infos { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 4px 12px; padding: 12px 8px 8px; }
.infos h3 { grid-column: 1 / -1; margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -.3px; }
.infos p { margin: 0; }
.stock { font-size: 13px; color: var(--gris); font-weight: 500; }
.stock::before { content: ''; display: inline-block; width: 8px; height: 8px; margin-right: 7px; border-radius: 50%; background: #4caf6a; }
.stock.epuise::before { background: var(--danger); }
.prix { font-size: 18px; font-weight: 800; text-align: right; }
.prix small { font-size: 12px; font-weight: 600; color: var(--gris); }

ion-fab-button { --background: var(--accent); --background-activated: #b4db45; --background-hover: #bde54d; --color: var(--encre); --border-radius: 20px; }
</style>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonHeader, IonContent, IonIcon, IonFab, IonFabButton, IonSpinner } from '@ionic/vue';
import { add, logOutOutline, searchOutline, imageOutline, bagHandleOutline, heart, heartOutline } from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import { utilisateur, role } from '@/services/session';
import { deconnexion } from '@/services/authService';
import { Produit ,Categorie,obtenirCategories,ecouterProduits, formatAriary, messageErreurFirestore } from '@/services/produitService';
import { basculerFavori as basculerFavoriFirestore, ecouterFavoris } from '@/services/favorisService';


const categories = ref<Categorie[]>([]);
const router = useRouter();
const produits = ref<Produit[]>([]);
const filtre = ref('tous');
const categorieChoisie = ref(''); 
const recherche = ref('');
const favorisIds = ref<string[]>([]);
const idFavoriEnCours = ref('');
const chargement = ref(true);
const erreur = ref('');
let arreter: (() => void) | null = null;
let arreterFavoris: (() => void) | null = null;

const filtres = computed(() => {
  const liste = [
  { valeur: 'tous', titre: 'Tous' },
  { valeur: 'vente', titre: 'Vente' },
  { valeur: 'location', titre: 'Location' },
  { valeur: 'favoris', titre: 'Mes favoris' },
  ];
  return liste;
});

const prenom = computed(() => {
  const u = utilisateur.value;
  if (!u) return '';
  const nom = u.displayName || (u.email ? u.email.split('@')[0] : '');
  return nom.split(' ')[0];
});

function nomCategorie(id: string): string {
  const c = categories.value.find((x) => x.id === id);
  return c ? c.nom : '';
}

const produitsFiltres = computed(() => {
  const mot = recherche.value.trim().toLowerCase();
  return produits.value.filter((p) => {
    if (filtre.value === 'favoris' && !favorisIds.value.includes(p.id)) return false;
    if ((filtre.value === 'vente' || filtre.value === 'location') && p.type !== filtre.value) return false;
    if (categorieChoisie.value !== '' && p.categorie !== categorieChoisie.value) return false;
    if (mot !== '' && p.titre.toLowerCase().indexOf(mot) < 0) return false;
    return true;
  });
});

onMounted(async () => {
   try {
    categories.value = await obtenirCategories();
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  }
  arreter = ecouterProduits(
    (liste) => {
      produits.value = liste;
      chargement.value = false;
    },
    (e) => {
      erreur.value = messageErreurFirestore(e);
      chargement.value = false;
    }
  );
  if (utilisateur.value) {
    arreterFavoris = ecouterFavoris(
      utilisateur.value.uid,
      (ids) => { favorisIds.value = ids; },
      (e) => { erreur.value = messageErreurFirestore(e); }
    );
  }
});

onUnmounted(() => {
  if (arreter) arreter();
  if (arreterFavoris) arreterFavoris();
});

function ouvrir(id: string) {
  router.push('/produit/' + id);
}

async function basculerFavori(id: string) {
  const uid = utilisateur.value ? utilisateur.value.uid : '';
  if (!uid || idFavoriEnCours.value !== '') return;
  erreur.value = '';
  idFavoriEnCours.value = id;
  try {
    await basculerFavoriFirestore(uid, id, favorisIds.value.includes(id));
  } catch (e) {
    erreur.value = messageErreurFirestore(e);
  } finally {
    idFavoriEnCours.value = '';
  }
}

async function quitter() {
  await deconnexion();
  router.replace('/login');
}
</script>
