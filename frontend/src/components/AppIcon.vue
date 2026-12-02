<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'menu'"><path d="M3 6h18M3 12h18M3 18h18" /></template>
    <template v-else-if="name === 'user'"><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6z" fill="currentColor" /></template>
    <template v-else-if="name === 'layers'"><path d="M12 3 2 8l10 5 10-5z" fill="currentColor" /><path d="m2 13 10 5 10-5M2 17l10 5 10-5" /></template>
    <template v-else-if="name === 'monitor'"><rect x="3" y="4" width="18" height="12" rx="1" /><path d="M8 20h8M12 16v4" /><path d="m10 8 4 2-4 2z" fill="currentColor" /></template>
    <template v-else-if="name === 'moneybag'"><path d="M9 3h6l-2 3h-2z" fill="currentColor" /><path d="M8 7h8c3 3 5 6 5 9a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5c0-3 2-6 5-9z" fill="currentColor" /><path d="M13.5 11.5c-.4-.6-1-.8-1.6-.8-1 0-1.6.6-1.6 1.2 0 1.6 3.4.9 3.4 2.6 0 .7-.7 1.3-1.8 1.3-.8 0-1.4-.3-1.8-.9M12 9.5v1.2M12 15.8V17" stroke="#2b5d7a" stroke-width="1.4" /></template>
    <template v-else-if="name === 'eye'"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></template>
    <template v-else-if="name === 'eye-off'"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6" /></template>
    <template v-else-if="name === 'gear'"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></template>
    <template v-else-if="name === 'dots'"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none" /></template>
    <template v-else-if="name === 'close'"><path d="M6 6l12 12M18 6 6 18" /></template>
    <template v-else-if="name === 'check'"><path d="m5 12 5 5L20 7" /></template>
    <template v-else-if="name === 'plus'"><path d="M12 5v14M5 12h14" /></template>
    <template v-else-if="name === 'people'"><circle cx="9" cy="8" r="3.5" fill="currentColor" /><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5z" fill="currentColor" /><circle cx="17" cy="9" r="2.8" /><path d="M17.5 14.5c2.6.3 4.5 2 4.5 4.5" /></template>
    <template v-else-if="name === 'back'"><path d="m15 18-6-6 6-6" /></template>
  </svg>
</template>

<script setup>
defineProps({ name: { type: String, required: true }, size: { type: [Number, String], default: 24 } });
</script>
