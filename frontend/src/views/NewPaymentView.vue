<template>
  <section>
    <AppHeader />
    <form class="page" @submit.prevent="submit">
      <h2 class="section-label">New partner payment</h2>
      <p v-if="config.requireApproval" class="dim note">An admin will review this payment before any money is sent.</p>
      <label class="form-label">Partner
        <select v-model="form.partnerId" class="field" required>
          <option value="" disabled>Choose a partner</option>
          <option v-for="p in partners" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </label>
      <p v-if="selected" class="dim bank">Pays to {{ selected.bank_account_name }} · {{ selected.bank_name }} {{ selected.bank_account_number }}</p>
      <p v-if="!partners.length && loaded" class="dim">No partners yet. <RouterLink to="/partners/new">Add a partner</RouterLink> first.</p>
      <label class="form-label">Amount (USD)
        <input v-model="form.amount" class="field" type="number" min="0.01" step="0.01" placeholder="0.00" required />
      </label>
      <label class="form-label">Invoice number
        <input v-model.trim="form.invoiceRef" class="field" placeholder="e.g. INV-1001" />
      </label>
      <label class="form-label">Description
        <input v-model.trim="form.description" class="field" placeholder="What is this payment for?" />
      </label>
      <label class="form-label">Due date
        <input v-model="form.dueDate" class="field" type="date" style="color-scheme: dark" />
      </label>
      <p v-if="error" class="error">{{ error }}</p>
      <div class="row2">
        <button class="btn btn-primary" :disabled="saving">{{ saving ? 'Saving…' : config.requireApproval ? 'Request' : 'Save' }}</button>
        <button type="button" class="btn btn-muted" @click="$router.back()">Back</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import { api } from '../api';

const route = useRoute();
const router = useRouter();
const partners = ref([]);
const loaded = ref(false);
const config = reactive({ requireApproval: true });
const form = reactive({ partnerId: route.query.partner ? Number(route.query.partner) : '', amount: '', invoiceRef: '', description: '', dueDate: '' });
const selected = computed(() => partners.value.find((p) => p.id === form.partnerId));
const saving = ref(false);
const error = ref('');

onMounted(async () => {
  try {
    const [p, c] = await Promise.all([api.partners(), api.paymentConfig()]);
    partners.value = p.partners;
    Object.assign(config, c);
  } catch (e) {
    error.value = e.message;
  } finally {
    loaded.value = true;
  }
});

async function submit() {
  error.value = '';
  saving.value = true;
  try {
    await api.createPayment({ ...form, amount: Number(form.amount), dueDate: form.dueDate || null });
    router.push('/payments');
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.note, .bank { margin: -6px 0 0; font-size: 12px; }
</style>
