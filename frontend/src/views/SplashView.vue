<template>
  <section class="splash">
    <div class="logo">
      <h1>{{ BRAND.name }}<span class="mark"></span></h1>
      <p>{{ BRAND.tagline }}</p>
    </div>
    <RouterLink :to="auth.isSignedIn ? '/payments' : '/signin'" class="next">NEXT</RouterLink>
  </section>
</template>

<script setup>
import { BRAND } from '../brand';
import { auth } from '../store';
</script>

<style scoped>
.splash { min-height: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 40% 24px 72px; }
.logo { text-align: center; }
h1 {
  position: relative; margin: 0; font-size: 84px; font-weight: 800; letter-spacing: -0.02em; line-height: 1;
  background: linear-gradient(180deg, #fff 0%, #fff 45%, #c9ced3 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
}
.mark { position: absolute; top: -6px; right: -22px; width: 14px; height: 26px; background: #e3242b; }
p { margin: 8px 0 0; font-weight: 700; letter-spacing: 0.03em; font-size: 15px; }
.next { color: #fff; text-decoration: none; font-weight: 700; font-size: 24px; letter-spacing: 0.04em; padding: 8px 20px; }
.next:hover { color: var(--accent-strong); }
</style>
