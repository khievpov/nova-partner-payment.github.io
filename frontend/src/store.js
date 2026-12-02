import { reactive } from 'vue';

const saved = (() => {
  try { return JSON.parse(localStorage.getItem('session') || 'null'); } catch { return null; }
})();

export const auth = reactive({
  token: saved?.token || null,
  user: saved?.user || null,
  get isSignedIn() { return !!this.token; },
  set(token, user) {
    this.token = token;
    this.user = user;
    try { localStorage.setItem('session', JSON.stringify({ token, user })); } catch {}
  },
  clear() {
    this.token = null;
    this.user = null;
    try { localStorage.removeItem('session'); } catch {}
  },
});
