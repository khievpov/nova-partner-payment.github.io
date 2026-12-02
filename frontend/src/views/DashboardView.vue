<template>
  <section>
    <AppHeader />
    <div class="content">
      <p v-if="loadError" class="error">{{ loadError }}</p>

      <div class="label-row">
        <h2 class="section-label">{{ featured?.status === 'pending' || !featured ? 'Payment to approve' : 'Payment' }}</h2>
        <RouterLink v-if="account" to="/account" class="balance">Balance {{ money(account.balance) }}</RouterLink>
      </div>

      <template v-if="featured">
        <PaymentCard :payment="featured" large />
        <p v-if="message" :class="messageType" role="status" class="msg">{{ message }}</p>

        <!-- Confirm pay -->
        <div v-if="mode === 'pay'" class="confirm">
          <p>Send <strong>{{ money(featured.amount) }}</strong> to <strong>{{ featured.partner_name }}</strong>
            ({{ featured.bank_name }} {{ featured.bank_account_number }})?</p>
          <div class="row">
            <button class="btn btn-primary" :disabled="busy" @click="pay">{{ busy ? 'Paying…' : 'Confirm' }}</button>
            <button class="btn btn-muted" :disabled="busy" @click="mode = ''">Cancel</button>
          </div>
        </div>
        <!-- Reject -->
        <div v-else-if="mode === 'reject'" class="confirm">
          <p>{{ isOwn ? 'Cancel this request?' : 'Reject this payment?' }}</p>
          <input v-model.trim="reason" class="field small" placeholder="Reason (optional)" />
          <div class="row">
            <button class="btn btn-danger" :disabled="busy" @click="reject">{{ busy ? 'Saving…' : isOwn ? 'Cancel request' : 'Reject' }}</button>
            <button class="btn btn-muted" :disabled="busy" @click="mode = ''">Back</button>
          </div>
        </div>
        <template v-else>
          <div class="row">
            <button class="btn btn-primary" :disabled="!featured.can_decide || featured.status !== 'pending'"
                    :title="blockedReason" @click="startPay">
              {{ featured.status === 'paid' ? 'Paid' : featured.status === 'rejected' ? 'Rejected' : 'Pay now' }}
            </button>
            <button class="btn btn-muted" @click="back">Back</button>
          </div>
          <p v-if="featured.status === 'pending' && blockedReason" class="hint">{{ blockedReason }}</p>
          <button v-if="featured.status === 'pending' && (featured.can_decide || isOwn)" class="link-btn"
                  @click="mode = 'reject'; message = ''">
            {{ isOwn && !featured.can_decide ? 'Cancel my request' : 'Reject payment' }}
          </button>
          <p v-if="featured.status === 'rejected' && featured.reject_reason" class="hint">Reason: {{ featured.reject_reason }}</p>
        </template>
      </template>
      <div v-else-if="!loading" class="empty">
        <p>No payments waiting for approval.</p>
        <RouterLink to="/payments/new" class="btn btn-primary">New payment</RouterLink>
      </div>
      <p v-else class="empty">Loading payments…</p>

      <template v-if="others.length">
        <h2 class="section-label more">Other payments</h2>
        <div class="grid">
          <PaymentCard v-for="p in others" :key="p.id" :payment="p" @select="select" />
        </div>
      </template>

      <nav class="quick" aria-label="Shortcuts">
        <RouterLink to="/payments/new"><span class="ring"><AppIcon name="layers" :size="30" /></span>New payment</RouterLink>
        <RouterLink to="/history"><span class="ring"><AppIcon name="monitor" :size="30" /></span>History</RouterLink>
        <RouterLink to="/partners"><span class="ring"><AppIcon name="people" :size="30" /></span>Partners</RouterLink>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import AppIcon from '../components/AppIcon.vue';
import PaymentCard from '../components/PaymentCard.vue';
import { api, money } from '../api';
import { auth } from '../store';

const router = useRouter();
const payments = ref([]);
const account = ref(null);
const selectedId = ref(null);
const loading = ref(true);
const loadError = ref('');
const mode = ref('');
const busy = ref(false);
const reason = ref('');
const message = ref('');
const messageType = ref('notice');

const defaultPayment = computed(() => payments.value.find((p) => p.status === 'pending') || null);
const featured = computed(() => payments.value.find((p) => p.id === selectedId.value) || defaultPayment.value);
// Pending first, then the 6 most recent decided ones.
const others = computed(() => {
  const rest = payments.value.filter((p) => p.id !== featured.value?.id);
  return [...rest.filter((p) => p.status === 'pending'), ...rest.filter((p) => p.status !== 'pending').slice(0, 6)];
});
const isOwn = computed(() => featured.value?.requested_by === auth.user?.id);
const blockedReason = computed(() => {
  const p = featured.value;
  if (!p || p.status !== 'pending' || p.can_decide) return '';
  if (auth.user?.role !== 'admin') return 'Waiting for an admin to approve this payment.';
  if (isOwn.value) return 'You requested this payment, so another admin must approve it.';
  return 'You cannot approve this payment.';
});

async function load() {
  try {
    const [p, a, me] = await Promise.all([api.payments(), api.account(), api.me()]);
    payments.value = p.payments;
    account.value = a.account;
    auth.set(auth.token, me.user); // picks up role changes
  } catch (e) {
    loadError.value = e.message;
  } finally {
    loading.value = false;
  }
}

function select(p) {
  selectedId.value = p.id;
  mode.value = '';
  message.value = '';
}

function back() {
  if (selectedId.value && selectedId.value !== defaultPayment.value?.id) {
    selectedId.value = null;
    mode.value = '';
    message.value = '';
  } else {
    router.push('/');
  }
}

function startPay() {
  message.value = '';
  mode.value = 'pay';
}

function replace(updated) {
  const i = payments.value.findIndex((p) => p.id === updated.id);
  payments.value[i] = updated;
  selectedId.value = updated.id;
}

async function pay() {
  busy.value = true;
  try {
    const res = await api.payPayment(featured.value.id);
    account.value = res.account;
    replace(res.payment);
    messageType.value = 'notice';
    message.value = `Paid ${money(res.payment.amount)} to ${res.payment.partner_name}. Reference ${res.transaction.reference}.`;
  } catch (e) {
    messageType.value = 'error';
    message.value = e.message;
  } finally {
    busy.value = false;
    mode.value = '';
  }
}

async function reject() {
  busy.value = true;
  try {
    const res = await api.rejectPayment(featured.value.id, reason.value);
    replace(res.payment);
    messageType.value = 'notice';
    message.value = 'Payment rejected. No money was sent.';
    reason.value = '';
  } catch (e) {
    messageType.value = 'error';
    message.value = e.message;
  } finally {
    busy.value = false;
    mode.value = '';
  }
}

onMounted(load);
</script>

<style scoped>
.content { padding: 24px 40px 40px; display: flex; flex-direction: column; }
.label-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.balance { font-size: 12px; color: var(--text-dim); text-decoration: none; white-space: nowrap; }
.balance:hover { color: #fff; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; margin-top: 26px; }
.row .btn { height: 36px; font-size: 15px; }
.msg { margin: 14px 0 0; }
.hint { margin: 10px 0 0; font-size: 12px; color: var(--text-dim); }
.link-btn { background: none; color: #ffb3b3; font-size: 13px; margin-top: 12px; align-self: flex-start; padding: 0; text-decoration: underline; }
.confirm { margin-top: 18px; background: rgba(15, 50, 72, 0.55); border-radius: var(--radius); padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
.confirm p { margin: 0; font-size: 14px; line-height: 1.4; }
.confirm .row { margin-top: 4px; }
.field.small { height: 38px; font-size: 14px; text-align: left; padding: 0 12px; }
.field.small::placeholder { text-transform: none; }
.more { margin-top: 48px; }
.grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 22px; }
.empty { text-align: center; color: var(--text-dim); display: flex; flex-direction: column; gap: 12px; align-items: center; }
.empty .btn { text-decoration: none; }
.quick { display: flex; justify-content: space-between; margin-top: 40px; }
.quick a { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--text-dim); text-decoration: none; font-size: 12px; }
.ring { width: 72px; height: 72px; border-radius: 50%; border: 3px solid var(--accent); display: grid; place-items: center; color: #fff; transition: background 0.15s; }
.quick a:hover .ring { background: rgba(24, 169, 214, 0.2); }
</style>
