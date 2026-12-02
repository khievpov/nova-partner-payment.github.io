<template>
  <header class="header">
    <RouterLink :to="auth.isSignedIn ? '/payments' : '/'" class="title">
      {{ BRAND.name }}<sup class="mark"></sup> {{ BRAND.appTitle.replace(BRAND.name, '').trim() }}
    </RouterLink>
    <button class="menu-btn" aria-label="Open menu" @click="open = true"><AppIcon name="menu" :size="30" /></button>

    <Transition name="drawer">
      <div v-if="open" class="overlay" @click.self="open = false">
        <nav class="drawer" aria-label="Main menu">
          <button class="close" aria-label="Close menu" @click="open = false"><AppIcon name="close" /></button>
          <p v-if="auth.user" class="who">
            {{ auth.user.full_name }}<small>{{ auth.user.email }}</small>
            <span class="role">{{ auth.user.role }}</span>
          </p>
          <template v-if="auth.isSignedIn">
            <RouterLink to="/payments" @click="open = false">Payments</RouterLink>
            <RouterLink to="/payments/new" @click="open = false">New payment</RouterLink>
            <RouterLink to="/partners" @click="open = false">Partners</RouterLink>
            <RouterLink to="/history" @click="open = false">Transaction history</RouterLink>
            <RouterLink to="/account" @click="open = false">Company account</RouterLink>
            <RouterLink to="/team" @click="open = false">Team</RouterLink>
            <button class="link" @click="signOut">Sign out</button>
          </template>
          <template v-else>
            <RouterLink to="/" @click="open = false">Home</RouterLink>
            <RouterLink to="/signin" @click="open = false">Sign in</RouterLink>
          </template>
        </nav>
      </div>
    </Transition>
  </header>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from './AppIcon.vue';
import { auth } from '../store';
import { BRAND } from '../brand';

const open = ref(false);
const router = useRouter();
function signOut() {
  open.value = false;
  auth.clear();
  router.push('/signin');
}
</script>

<style scoped>
.header { display: flex; align-items: center; justify-content: space-between; padding: 36px 28px 12px; }
.title { color: #fff; text-decoration: none; font-weight: 700; font-size: 17px; letter-spacing: 0.02em; }
.mark { display: inline-block; width: 4px; height: 8px; background: #e3242b; margin: 0 4px 0 1px; vertical-align: super; }
.menu-btn { background: none; color: #fff; padding: 4px; }
.overlay { position: fixed; inset: 0; background: rgba(5, 25, 40, 0.45); z-index: 20; display: flex; justify-content: flex-end; }
.drawer {
  width: 260px; max-width: 80%; height: 100%; background: var(--bg-deep); padding: 24px;
  display: flex; flex-direction: column; gap: 6px; box-shadow: -10px 0 30px rgba(0, 0, 0, 0.3);
}
.drawer a, .drawer .link {
  color: #fff; text-decoration: none; padding: 12px 8px; border-radius: 6px; text-align: left;
  background: none; font-weight: 500;
}
.drawer a:hover, .drawer .link:hover, .drawer a.router-link-exact-active { background: rgba(255, 255, 255, 0.08); }
.close { align-self: flex-end; background: none; color: #fff; margin-bottom: 8px; }
.who { margin: 0 0 12px; font-weight: 600; display: flex; flex-direction: column; gap: 2px; }
.who small { color: var(--text-dim); font-weight: 400; }
.role { align-self: flex-start; margin-top: 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; background: var(--accent); padding: 2px 8px; border-radius: 10px; }
.drawer-enter-active, .drawer-leave-active { transition: opacity 0.2s; }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
</style>
