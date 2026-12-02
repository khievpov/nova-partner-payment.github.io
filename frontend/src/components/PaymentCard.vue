<template>
  <article class="card" :class="{ large, selected, done: payment.status !== 'pending' }" tabindex="0"
           @click="$emit('select', payment)" @keydown.enter="$emit('select', payment)">
    <div class="top">
      <h3>{{ payment.partner_name }}</h3>
      <AppIcon name="dots" :size="20" class="dots" />
    </div>
    <p v-if="large" class="desc">
      {{ [payment.invoice_ref, payment.description].filter(Boolean).join(' · ') || 'Partner payment' }}
    </p>
    <p class="amount"><sup>$</sup>{{ amount }}</p>
    <p v-if="large" class="meta">
      <span>{{ payment.bank_name }} · {{ payment.bank_account_number }}</span>
      <span v-if="payment.due_date && payment.status === 'pending'">Due {{ dueShort }}</span>
    </p>
    <p v-if="large" class="meta">
      <span>Requested by {{ payment.requested_by_name || '—' }}</span>
      <StatusTag :status="payment.status" />
    </p>
    <StatusTag v-else :status="payment.status" class="small-tag" />
  </article>
</template>

<script setup>
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import StatusTag from './StatusTag.vue';

const props = defineProps({ payment: Object, large: Boolean, selected: Boolean });
defineEmits(['select']);
const dueShort = computed(() =>
  props.payment.due_date ? new Date(props.payment.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
const amount = computed(() => Number(props.payment.amount).toLocaleString('en-US', { maximumFractionDigits: 2 }));
</script>

<style scoped>
.card {
  position: relative; background: var(--card); border-radius: var(--radius); padding: 18px 22px;
  cursor: pointer; outline: none; transition: box-shadow 0.15s;
}
.card:hover, .card:focus-visible { box-shadow: 0 0 0 2px rgba(24, 169, 214, 0.6); }
.card.selected { box-shadow: 0 0 0 2px var(--accent-strong); }
.card.done:not(.large) { opacity: 0.65; }
.card { min-width: 0; }
.top { min-width: 0; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
h3 { margin: 0; font-size: 15px; font-weight: 500; line-height: 1.3; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }
.large h3 { font-size: 17px; }
.dots { color: var(--accent-strong); margin-right: -8px; flex: none; }
.desc { margin: 6px 0 0; font-size: 12px; color: var(--text-dim); }
.amount { margin: 12px 0 0; font-size: 28px; font-weight: 500; }
.large .amount { font-size: 32px; }
.amount sup { font-size: 14px; margin-right: 6px; vertical-align: 14px; }
.meta span:last-child { white-space: nowrap; }
.meta { margin: 6px 0 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: var(--text-dim); }
.small-tag { margin-top: 8px; display: inline-block; }
</style>
