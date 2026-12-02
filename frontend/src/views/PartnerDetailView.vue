<template>
  <section>
    <AppHeader />
    <div class="page">
      <p v-if="error" class="error">{{ error }}</p>
      <template v-if="partner">
        <h2 class="section-label">Partner</h2>
        <div class="panel">
          <h3>{{ partner.name }} <span v-if="!partner.active" class="inactive">Inactive</span></h3>
          <dl>
            <dt>Bank</dt><dd>{{ partner.bank_name }}</dd>
            <dt>Account name</dt><dd>{{ partner.bank_account_name }}</dd>
            <dt>Account number</dt><dd>{{ partner.bank_account_number }}</dd>
            <template v-if="partner.contact_name"><dt>Contact</dt><dd>{{ partner.contact_name }}</dd></template>
            <template v-if="partner.email"><dt>Email</dt><dd>{{ partner.email }}</dd></template>
            <template v-if="partner.phone"><dt>Phone</dt><dd>{{ partner.phone }}</dd></template>
          </dl>
          <div class="totals">
            <div><small>Total paid</small><strong>{{ money(totalPaid) }}</strong></div>
            <div><small>Awaiting approval</small><strong>{{ money(totalPending) }}</strong></div>
          </div>
        </div>
        <div class="row2">
          <RouterLink v-if="partner.active" :to="`/payments/new?partner=${partner.id}`" class="btn btn-primary">Pay</RouterLink>
          <RouterLink :to="`/partners/${partner.id}/edit`" class="btn btn-soft">Edit</RouterLink>
        </div>

        <h2 class="section-label hist">Payment history</h2>
        <p v-if="!payments.length" class="dim">No payments to this partner yet.</p>
        <ul v-else class="list">
          <li v-for="p in payments" :key="p.id" class="list-item">
            <div class="main">
              <strong>{{ p.invoice_ref || 'Payment #' + p.id }}</strong>
              <small v-if="p.description">{{ p.description }}</small>
              <small>Requested by {{ p.requested_by_name || '—' }} · {{ shortDate(p.created_at) }}</small>
              <small v-if="p.decided_by_name">{{ p.status === 'paid' ? 'Paid' : 'Rejected' }} by {{ p.decided_by_name }} · {{ shortDate(p.decided_at) }}</small>
              <small v-if="p.reject_reason">Reason: {{ p.reject_reason }}</small>
            </div>
            <div class="amt">{{ money(p.amount) }}<StatusTag :status="p.status" /></div>
          </li>
        </ul>
      </template>
      <RouterLink to="/partners" class="btn btn-muted">Back</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import StatusTag from '../components/StatusTag.vue';
import { api, money, shortDate } from '../api';

const route = useRoute();
const partner = ref(null);
const payments = ref([]);
const error = ref('');
const sum = (s) => payments.value.filter((p) => p.status === s).reduce((t, p) => t + Number(p.amount), 0);
const totalPaid = computed(() => sum('paid'));
const totalPending = computed(() => sum('pending'));

onMounted(async () => {
  try {
    const res = await api.partner(route.params.id);
    partner.value = res.partner;
    payments.value = res.payments;
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<style scoped>
h3 { margin: 0 0 12px; font-size: 19px; font-weight: 600; }
.inactive { font-size: 11px; background: rgba(0,0,0,0.25); padding: 2px 8px; border-radius: 10px; vertical-align: middle; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0; font-size: 13px; }
dt { color: var(--text-dim); }
dd { margin: 0; word-break: break-word; }
.totals { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.15); }
.totals div { display: flex; flex-direction: column; gap: 2px; }
.totals small { color: var(--text-dim); font-size: 11px; text-transform: uppercase; }
.totals strong { font-size: 20px; font-weight: 600; }
.hist { margin-top: 20px; margin-bottom: 0; }
.btn-muted { text-decoration: none; margin-top: 12px; }
</style>
