import { createRouter, createWebHistory } from 'vue-router';
import { auth } from './store';
import SplashView from './views/SplashView.vue';
import AuthView from './views/AuthView.vue';
import DashboardView from './views/DashboardView.vue';
import NewPaymentView from './views/NewPaymentView.vue';
import PartnersView from './views/PartnersView.vue';
import PartnerDetailView from './views/PartnerDetailView.vue';
import PartnerFormView from './views/PartnerFormView.vue';
import HistoryView from './views/HistoryView.vue';
import AccountView from './views/AccountView.vue';
import TeamView from './views/TeamView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'splash', component: SplashView },
    { path: '/signin', name: 'auth', component: AuthView },
    { path: '/payments', name: 'dashboard', component: DashboardView, meta: { auth: true } },
    { path: '/payments/new', name: 'new-payment', component: NewPaymentView, meta: { auth: true } },
    { path: '/partners', name: 'partners', component: PartnersView, meta: { auth: true } },
    { path: '/partners/new', name: 'partner-new', component: PartnerFormView, meta: { auth: true } },
    { path: '/partners/:id', name: 'partner', component: PartnerDetailView, meta: { auth: true } },
    { path: '/partners/:id/edit', name: 'partner-edit', component: PartnerFormView, meta: { auth: true } },
    { path: '/history', name: 'history', component: HistoryView, meta: { auth: true } },
    { path: '/account', name: 'account', component: AccountView, meta: { auth: true } },
    { path: '/team', name: 'team', component: TeamView, meta: { auth: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  if (to.meta.auth && !auth.isSignedIn) return { name: 'auth' };
  if (to.name === 'auth' && auth.isSignedIn) return { name: 'dashboard' };
});

export default router;
