import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import HomePage from '../views/HomePage.vue';
import LoginPage from '../views/LoginPage.vue';
import ProduitFormPage from '../views/ProduitFormPage.vue';
import ProduitFichePage from '../views/ProduitFichePage.vue';
import CommandePage from '../views/CommandePage.vue';
import CommandesPage from '../views/CommandesPage.vue';
import VentesPage from '../views/VentesPage.vue';
import NotificationsPage from '../views/NotificationsPage.vue';
import { utilisateur, role, authPret } from '@/services/session';

const routes: Array<RouteRecordRaw> = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'Home', component: HomePage, meta: { connexionRequise: true } },
  { path: '/login', name: 'Login', component: LoginPage },
  { path: '/produit/nouveau', component: ProduitFormPage, meta: { connexionRequise: true, clientRequis: true } },
  { path: '/produit/:id/modifier', component: ProduitFormPage, meta: { connexionRequise: true, clientRequis: true } },
  { path: '/produit/:id/commander', component: CommandePage, meta: { connexionRequise: true, clientRequis: true } },
  { path: '/produit/:id', component: ProduitFichePage, meta: { connexionRequise: true } },
  { path: '/ventes', component: () => import('@/views/CommandesPage.vue'), meta: { connexionRequise: true, clientRequis: true } },
  { path: '/commandes', component: CommandesPage, meta: { connexionRequise: true, clientRequis: true } },
  { path: '/commandes-recues', redirect: '/ventes' },
  { path: '/statistiques', component: VentesPage, meta: { connexionRequise: true, clientRequis: true } },
  { path: '/publications-a-valider', component: () => import('@/views/PublicationsPage.vue'), meta: { connexionRequise: true, adminRequis: true } },
  { path: '/notifications', component: NotificationsPage, meta: { connexionRequise: true } },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Avant chaque page : on attend que Firebase ait vérifié la connexion
router.beforeEach(async (to) => {
  await authPret;
  if (to.meta.connexionRequise && !utilisateur.value) return '/login';
  if (to.meta.adminRequis && role.value !== 'admin') return '/home';
  if (to.meta.clientRequis && role.value !== 'client') {
    return role.value === 'admin' ? '/publications-a-valider' : '/home';
  }
  if (to.path === '/login' && utilisateur.value) return '/home';
});

export default router;