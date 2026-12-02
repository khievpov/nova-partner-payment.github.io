<template>
  <section>
    <AppHeader />
    <div class="page">
      <h2 class="section-label">Team</h2>
      <p class="dim intro">Admins approve and pay partner payments. Staff can add partners and request payments.</p>
      <p v-if="error" class="error">{{ error }}</p>
      <ul class="list">
        <li v-for="u in users" :key="u.id" class="list-item">
          <div class="main">
            <strong>{{ u.full_name }}<span v-if="u.id === auth.user?.id" class="dim"> (you)</span></strong>
            <small>{{ u.email }}</small>
          </div>
          <select v-if="isAdmin" class="field role" :value="u.role" @change="setRole(u, $event.target.value)">
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
          <span v-else class="badge">{{ u.role }}</span>
        </li>
      </ul>
      <RouterLink to="/payments" class="btn btn-muted back">Back</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import AppHeader from '../components/AppHeader.vue';
import { api } from '../api';
import { auth } from '../store';

const users = ref([]);
const error = ref('');
const isAdmin = computed(() => auth.user?.role === 'admin');

async function load() {
  try { users.value = (await api.team()).users; } catch (e) { error.value = e.message; }
}

async function setRole(u, role) {
  error.value = '';
  try {
    await api.setRole(u.id, role);
    if (u.id === auth.user.id) auth.set(auth.token, { ...auth.user, role });
  } catch (e) {
    error.value = e.message;
  }
  await load();
}

onMounted(load);
</script>

<style scoped>
.intro { margin: -6px 0 0; font-size: 12px; }
.role { width: 100px; height: 34px; font-size: 13px; }
.badge { font-size: 11px; text-transform: uppercase; background: var(--accent); padding: 2px 8px; border-radius: 10px; }
.back { text-decoration: none; }
</style>
