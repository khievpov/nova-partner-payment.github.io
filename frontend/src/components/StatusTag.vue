<template>
  <span class="tag" :class="status">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue';
const props = defineProps({ status: String });
const label = computed(() => ({ pending: 'Awaiting approval', paid: 'Paid', rejected: 'Rejected' })[props.status] || props.status);
</script>

<style scoped>
.tag { font-size: 11px; padding: 2px 8px; border-radius: 10px; font-weight: 600; white-space: nowrap; }
.pending { background: rgba(255, 196, 0, 0.2); color: #ffe39a; }
.paid { background: rgba(78, 224, 165, 0.22); color: #c9f7e4; }
.rejected { background: rgba(255, 107, 107, 0.22); color: #ffd0d0; }
</style>
