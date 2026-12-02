<template>
  <section>
    <AppHeader />
    <form class="page" @submit.prevent="submit">
      <h2 class="section-label">{{ isEdit ? 'Edit partner' : 'Add partner' }}</h2>
      <label class="form-label">Partner / company name *<input v-model.trim="form.name" class="field" required /></label>
      <label class="form-label">Bank name *<input v-model.trim="form.bank_name" class="field" required /></label>
      <label class="form-label">Bank account name *<input v-model.trim="form.bank_account_name" class="field" required /></label>
      <label class="form-label">Bank account number *<input v-model.trim="form.bank_account_number" class="field" inputmode="numeric" required /></label>
      <label class="form-label">Contact person<input v-model.trim="form.contact_name" class="field" /></label>
      <label class="form-label">Email<input v-model.trim="form.email" class="field" type="email" /></label>
      <label class="form-label">Phone<input v-model.trim="form.phone" class="field" type="tel" /></label>
      <label v-if="isEdit" class="check"><input v-model="form.active" type="checkbox" /> Active (can receive new payments)</label>
      <p v-if="error" class="error">{{ error }}</p>
      <div class="row2">
        <button class="btn btn-primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        <button type="button" class="btn btn-muted" @click="$router.back()">Back</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import { api } from '../api';

const route = useRoute();
const router = useRouter();
const isEdit = !!route.params.id;
const form = reactive({ name: '', bank_name: '', bank_account_name: '', bank_account_number: '', contact_name: '', email: '', phone: '', active: true });
const saving = ref(false);
const error = ref('');

onMounted(async () => {
  if (!isEdit) return;
  try {
    const { partner } = await api.partner(route.params.id);
    for (const k of Object.keys(form)) form[k] = partner[k] ?? form[k];
  } catch (e) {
    error.value = e.message;
  }
});

async function submit() {
  error.value = '';
  saving.value = true;
  try {
    const { partner } = isEdit ? await api.updatePartner(route.params.id, form) : await api.createPartner(form);
    router.push(`/partners/${partner.id}`);
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.check { display: flex; gap: 8px; align-items: center; font-size: 14px; }
</style>
