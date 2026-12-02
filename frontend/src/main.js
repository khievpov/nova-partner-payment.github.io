import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './assets/main.css';
import { BRAND } from './brand';

document.title = BRAND.appTitle;
createApp(App).use(router).mount('#app');
