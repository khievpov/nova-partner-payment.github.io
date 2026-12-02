<template>
  <section>
    <AppHeader />
    <div class="page">
      <div class="head">
        <h2 class="section-label">Partners</h2>
        <RouterLink to="/partners/new" class="btn btn-primary add">+ Add</RouterLink>
      </div>
      <input v-model.trim="q" class="field search" placeholder="Search partners" />
      <p v-if="error" class="error">{{ error }}</p>
      <p v-else-if="loading" class="dim">Loading…</p>
      <p v-else-if="!filtered.length" class="dim">No partners found.</p>
      <ul v-else class="list">
        <li v-for="p in filtered" :key="p.id">
          <RouterLink :to="`/partners/${p.id}`" class="list-item">
            <div class="main">
              <strong>{{ p.name }}</strong>
              <small>{{ p.bank_name }} · {{ p.bank_account_number }}</small>
              <small v-if="p.contact_name">{{ p.contact_name }}</small>
            </div>
            <div class="amt">
              {{ money(p.total_paid) }}
              <small>paid</small>
              <small v-if="p.pending_count" class="pending">{{ p.pending_count }} awaiting</small>
            </div>
          </RouterLink>
        </li>
      </ul>
      <RouterLink to="/payments" class="btn btn-muted">Back</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import AppHeader from '../components/AppHeader.vue';
import { api, money } from '../api';

const partners = ref([]);
const loading = ref(true);
const error = ref('');
const q = ref('');
const filtered = computed(() => {
  const s = q.value.toLowerCase();
  return s ? partners.value.filter((p) => [p.name, p.contact_name, p.bank_account_number].join(' ').toLowerCase().includes(s)) : partners.value;
});

onMounted(async () => {
  try { partners.value = (await api.partners()).partners; } catch (e) { error.value = e.message; } finally { loading.value = false; }
});
</script>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.head .section-label { margin: 0; }
.add { height: 34px; padding: 0 14px; font-size: 13px; text-decoration: none; }
.search { text-align: left; padding: 0 14px; font-size: 14px; height: 40px; }
.search::placeholder { text-transform: none; }
.pending { color: #ffe39a !important; }
.btn-muted { text-decoration: none; margin-top: 12px; }
</style>
