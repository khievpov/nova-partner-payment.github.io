<template>
  <section>
    <AppHeader />
    <div class="page">
      <h2 class="section-label">Company account</h2>
      <p v-if="error" class="error">{{ error }}</p>
      <div v-if="account" class="panel card">
        <small>{{ account.name }}</small>
        <p class="bal">{{ money(account.balance, account.currency) }}</p>
        <small>Account number</small>
        <p class="num">{{ account.account_number }}</p>
      </div>

      <form v-if="auth.user?.role === 'admin'" class="panel deposit" @submit.prevent="deposit">
        <small>Add funds (admin)</small>
        <input v-model="amount" class="field" type="number" min="0.01" step="0.01" placeholder="Amount" required />
        <button class="btn btn-primary" :disabled="busy">{{ busy ? 'Saving…' : 'Deposit' }}</button>
        <p v-if="notice" class="notice">{{ notice }}</p>
      </form>
      <RouterLink to="/payments" class="btn btn-muted back">Back</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import AppHeader from '../components/AppHeader.vue';
import { api, money } from '../api';
import { auth } from '../store';

const account = ref(null);
const error = ref('');
const amount = ref('');
const busy = ref(false);
const notice = ref('');

onMounted(async () => {
  try { account.value = (await api.account()).account; } catch (e) { error.value = e.message; }
});

async function deposit() {
  busy.value = true; error.value = ''; notice.value = '';
  try {
    account.value = (await api.deposit(Number(amount.value))).account;
    notice.value = `Deposited ${money(amount.value)}.`;
    amount.value = '';
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.card { display: flex; flex-direction: column; }
small { color: var(--text-dim); font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
.bal { font-size: 34px; font-weight: 600; margin: 4px 0 18px; }
.num { margin: 4px 0 0; font-size: 16px; letter-spacing: 0.06em; }
.deposit { display: flex; flex-direction: column; gap: 10px; }
.deposit .field { text-align: left; padding: 0 14px; }
.deposit .field::placeholder { text-transform: none; }
.back { text-decoration: none; }
</style>
