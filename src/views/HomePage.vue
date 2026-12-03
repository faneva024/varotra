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

        <div class="recherche">
          <ion-icon :icon="searchOutline"></ion-icon>
          <input v-model="recherche" type="search" placeholder="Rechercher un produit" />
        </div>

        <div class="puces">
          <button v-for="f in filtres" :key="f.valeur" class="puce"
            :class="{ active: filtre === f.valeur }" @click="filtre = f.valeur">
            {{ f.titre }}
          </button>
        </div>
        <div class="puces">
          <button class="puce" :class="{ active: categorieChoisie === '' }"
            @click="categorieChoisie = ''">
            Toutes catégories
          </button>
          <button v-for="c in categories" :key="c.id" class="puce"
            :class="{ active: categorieChoisie === c.id }" @click="categorieChoisie = c.id">
            {{ c.nom }}
          </button>
        </div>
      </div>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="centre" v-if="chargement"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
      <div class="erreur" v-if="erreur">{{ erreur }}</div>

      <div class="vide" v-if="!chargement && !erreur && produitsFiltres.length === 0">
        <ion-icon :icon="bagHandleOutline"></ion-icon>
        <p>Aucun produit trouvé.</p>
      </div>

      <div class="grille">
        <article v-for="p in produitsFiltres" :key="p.id" class="carte" @click="ouvrir(p.id)">
          <div class="photo">
            <img v-if="p.miniature" :src="p.miniature" :alt="p.titre" />
            <div v-else class="sans-photo"><ion-icon :icon="imageOutline"></ion-icon></div>
            <span class="etiquette" :class="p.type">{{ p.type === 'vente' ? 'Vente' : 'Location' }}</span>
            <span class="rupture" v-if="!p.disponible || p.stock <= 0">Indisponible</span>
          </div>
          <div class="infos">
            <h3>{{ p.titre }}</h3>
            <p class="prix">{{ formatAriary(p.prix) }}<small v-if="p.type === 'location'"> / jour</small></p>
            <p class="stock">{{ p.stock > 0 ? p.stock + ' en stock' : 'Rupture de stock' }}</p>
          </div>
        </article>
      </div>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end" v-if="role === 'admin'">
        <ion-fab-button @click="router.push('/produit/nouveau')">
          <ion-icon :icon="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>

    <BarreNavigation />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonHeader, IonContent, IonIcon, IonFab, IonFabButton, IonSpinner } from '@ionic/vue';
import { add, logOutOutline, searchOutline, imageOutline, bagHandleOutline } from 'ionicons/icons';
import BarreNavigation from '@/components/BarreNavigation.vue';
import { utilisateur, role } from '@/services/session';
import { deconnexion } from '@/services/authService';
import { Produit ,Categorie,obtenirCategories,ecouterProduits, formatAriary, messageErreurFirestore } from '@/services/produitService';


const categories = ref<Categorie[]>([]);
const router = useRouter();
const produits = ref<Produit[]>([]);
const filtre = ref('tous');
const categorieChoisie = ref(''); 
const recherche = ref('');
const chargement = ref(true);
const erreur = ref('');
let arreter: (() => void) | null = null;

const filtres = [
  { valeur: 'tous', titre: 'Tous' },
  { valeur: 'vente', titre: 'Vente' },
  { valeur: 'location', titre: 'Location' },
];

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
    if (filtre.value !== 'tous' && p.type !== filtre.value) return false;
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
});

onUnmounted(() => {
  if (arreter) arreter();
});

function ouvrir(id: string) {
  router.push('/produit/' + id);
}

async function quitter() {
  await deconnexion();
  router.replace('/login');
}
</script>

<style scoped>
.hero {
  background: linear-gradient(160deg, #16a34a 0%, #0f7a37 100%);
  color: #ffffff;
  padding: calc(env(safe-area-inset-top, 0px) + 18px) 18px 18px;
  border-radius: 0 0 28px 28px;
}
.ligne { display: flex; justify-content: space-between; align-items: flex-start; }
.bonjour { margin: 0; opacity: 0.85; font-size: 14px; }
.hero h1 { margin: 2px 0 0; font-size: 24px; font-weight: 800; }
.role {
  display: inline-block;
  margin-top: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 12px;
  font-weight: 600;
}
.rond {
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.recherche {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  color: #6b7280;
  border-radius: 14px;
  padding: 0 14px;
  height: 46px;
}
.recherche input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 15px;
  color: #1f2937;
}

.puces + .puces { display: flex; gap: 8px; margin-top: 8px; overflow-x: auto; }
.puce {
  border: 0;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  white-space: nowrap;
}
.puce.active { background: #ffffff; color: #16a34a; }

.centre { text-align: center; padding: 30px 0; }
.erreur { padding: 10px 12px; border-radius: 12px; background: #fee2e2; color: #b91c1c; font-size: 14px; }
.vide { text-align: center; padding: 50px 0; color: #9ca3af; font-size: 15px; }
.vide ion-icon { font-size: 56px; }

.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 14px; }
.carte {
  background: #ffffff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(16, 24, 40, 0.08);
  cursor: pointer;
}
.photo { position: relative; aspect-ratio: 1 / 1; background: #e5e7eb; }
.photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sans-photo { height: 100%; display: flex; align-items: center; justify-content: center; font-size: 40px; color: #9ca3af; }
.etiquette {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #ffffff;
}
.etiquette.vente { background: #16a34a; }
.etiquette.location { background: #0d9488; }
.rupture {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 5px 0;
  text-align: center;
  background: rgba(31, 41, 55, 0.75);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
}
.infos { padding: 10px 12px 12px; }
.infos h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 38px;
}

.categorie { margin: 2px 0 0; color: #6b7280; font-size: 12px; font-weight: 600; }

.prix { margin: 6px 0 0; color: #16a34a; font-weight: 800; font-size: 16px; }
.prix small { color: #6b7280; font-weight: 500; font-size: 12px; }
.stock { margin: 2px 0 0; color: #9ca3af; font-size: 12px; }
</style>