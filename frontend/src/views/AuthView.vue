<template>
  <section>
    <AppHeader />
    <form class="form" @submit.prevent="submit" novalidate>
      <h2 class="sr-only">{{ mode === 'signin' ? 'Sign in' : 'Create an account' }}</h2>

      <label v-if="mode === 'register'" class="with-icon">
        <span class="sr-only">Full name</span>
        <input v-model.trim="fullName" class="field" placeholder="Full name" autocomplete="name" />
      </label>

      <label class="with-icon">
        <span class="sr-only">Email</span>
        <AppIcon v-if="!email" name="user" :size="22" class="inline-icon" />
        <input v-model.trim="email" class="field" :class="{ pad: !email }" type="email" placeholder="Email" autocomplete="email" />
      </label>

      <label>
        <span class="sr-only">Password</span>
        <input v-model="password" class="field password" :type="showPassword ? 'text' : 'password'"
               placeholder="••••••" :autocomplete="mode === 'signin' ? 'current-password' : 'new-password'" />
      </label>

      <hr class="divider" />

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div v-if="DEMO && mode === 'signin'" class="demo">
        <p class="hint">Demo mode: sample data, saved only in this browser. Password <b>password123</b>.</p>
        <div class="demo-row">
          <button v-for="u in DEMO_USERS" :key="u.email" type="button" class="btn btn-soft demo-btn"
                  @click="email = u.email; password = 'password123'">Use {{ u.label }}</button>
          <button type="button" class="btn btn-soft demo-btn" @click="resetDemo(); error = 'Demo data reset'">Reset</button>
        </div>
      </div>
      <p v-if="mode === 'register' && !error" class="hint">Use your work email. Password must be at least 8 characters. New accounts start as staff; an admin can promote you.</p>

      <div class="actions">
        <button type="button" class="icon-btn" :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword">
          <AppIcon :name="showPassword ? 'eye-off' : 'eye'" :size="26" />
        </button>
        <button class="btn btn-primary main" :disabled="loading">
          {{ loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up' }}
        </button>
        <button type="button" class="icon-btn" :class="{ on: remember }" aria-label="Remember my email"
                :title="remember ? 'Email will be remembered' : 'Remember my email'" @click="remember = !remember">
          <AppIcon name="gear" :size="26" />
        </button>
      </div>

      <button type="button" class="btn btn-soft btn-block" @click="toggleMode">
        {{ mode === 'signin' ? 'Create an account' : 'I already have an account' }}
      </button>
    </form>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AppHeader from '../components/AppHeader.vue';
import AppIcon from '../components/AppIcon.vue';
import { api, DEMO } from '../api';
import { DEMO_USERS, resetDemo } from '../demo';
import { auth } from '../store';

const router = useRouter();
const mode = ref('signin');
const remembered = (() => { try { return localStorage.getItem('rememberEmail') || ''; } catch { return ''; } })();
const fullName = ref('');
const email = ref(remembered);
const password = ref('');
const remember = ref(!!remembered);
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

function toggleMode() {
  mode.value = mode.value === 'signin' ? 'register' : 'signin';
  error.value = '';
}

async function submit() {
  error.value = '';
  if (!email.value || !password.value) return (error.value = 'Enter your email and password');
  if (mode.value === 'register' && !fullName.value) return (error.value = 'Enter your full name');
  loading.value = true;
  try {
    const { token, user } = mode.value === 'signin'
      ? await api.login(email.value, password.value)
      : await api.register(fullName.value, email.value, password.value);
    try {
      remember.value ? localStorage.setItem('rememberEmail', email.value) : localStorage.removeItem('rememberEmail');
    } catch {}
    auth.set(token, user);
    router.push('/payments');
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.form { padding: 70px 40px 40px; display: flex; flex-direction: column; gap: 20px; }
.with-icon { position: relative; display: block; }
.inline-icon { position: absolute; left: calc(50% - 56px); top: 12px; pointer-events: none; }
.field.pad { padding-left: 34px; }
.password::placeholder { letter-spacing: 0.35em; font-size: 20px; }
.divider { border: 0; border-top: 2px solid var(--accent); margin: 50px 0 30px; opacity: 0.8; }
.demo { display: grid; gap: 8px; }
.demo .hint { margin: 0; }
.demo-row { display: flex; gap: 8px; justify-content: center; }
.demo-btn { padding: 6px 12px; font-size: 13px; }
.hint { margin: -10px 0 0; font-size: 12px; color: var(--text-dim); text-align: center; }
.actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px; }
.main { flex: 0 1 172px; }
.icon-btn { background: none; color: var(--accent-strong); padding: 6px; border-radius: 50%; opacity: 0.85; }
.icon-btn.on { opacity: 1; filter: drop-shadow(0 0 6px rgba(24, 169, 214, 0.8)); }
.btn-soft { margin-top: 18px; text-transform: uppercase; }
</style>
