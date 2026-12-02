<template>
  <div class="stage">
    <main class="phone">
      <BubbleBackdrop />
      <div class="screen">
        <RouterView v-slot="{ Component }">
          <Transition name="fade" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </div>
    </main>
  </div>
</template>

<script setup>
import BubbleBackdrop from './components/BubbleBackdrop.vue';
</script>

<style>
.stage { min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.phone {
  position: relative; width: 100%; max-width: 420px; height: 100vh; height: 100dvh;
  background: linear-gradient(135deg, #2f6585 0%, #2b5d7a 45%, #285773 46%, #2d607d 100%);
  overflow: hidden;
}
@media (min-width: 480px) {
  .phone {
    height: min(860px, calc(100vh - 48px)); border-radius: 44px;
    border: 10px solid #111; box-shadow: 0 30px 60px rgba(0, 0, 0, 0.35);
  }
}
.screen { position: relative; z-index: 1; height: 100%; overflow-y: auto; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
