<template>
  <section>
    <AppHeader />
    <div class="page">
      <h2 class="section-label">Transaction history</h2>
      <p v-if="error" class="error">{{ error }}</p>
      <p v-else-if="loading" class="dim">Loading…</p>
      <p v-else-if="!items.length" class="dim">No transactions yet.</p>
      <ul v-else class="list">
        <li v-for="t in items" :key="t.id">
          <component :is="t.partner_id ? RouterLink : 'div'" :to="t.partner_id ? `/partners/${t.partner_id}` : undefined" class="list-item">
            <div class="main">
              <strong>{{ t.type === 'deposit' ? 'Deposit' : t.partner_name }}</strong>
              <small>{{ t.invoice_ref ? t.invoice_ref + ' · ' : '' }}{{ dateTime(t.created_at) }}</small>
              <small>{{ t.by_name ? 'By ' + t.by_name + ' · ' : '' }}<span class="ref">{{ t.reference }}</span></small>
            </div>
            <div class="amt" :class="{ plus: Number(t.amount) > 0 }">
              {{ Number(t.amount) > 0 ? '+' : '' }}{{ money(t.amount) }}
              <small>Bal. {{ money(t.balance_after) }}</small>
            </div>
          </component>
        </li>
      </ul>
      <RouterLink to="/payments" class="btn btn-muted back">Back</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import { api, money, dateTime } from '../api';

const items = ref([]);
const loading = ref(true);
const error = ref('');
onMounted(async () => {
  try { items.value = (await api.transactions()).transactions; } catch (e) { error.value = e.message; } finally { loading.value = false; }
});
</script>

<style scoped>
.ref { font-family: ui-monospace, monospace; font-size: 11px; }
.plus { color: var(--success); }
.back { text-decoration: none; margin-top: 12px; }
</style>
