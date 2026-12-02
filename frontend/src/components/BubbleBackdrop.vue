<template>
  <div class="bubbles" aria-hidden="true">
    <span class="b b1"></span><span class="b b2"></span><span class="b b3"></span><span class="b b4"></span>
  </div>
</template>

<style scoped>
.bubbles { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
.b {
  position: absolute; border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.55), rgba(140, 170, 195, 0.35) 45%, rgba(50, 95, 125, 0.15) 75%);
  box-shadow: 6px 10px 24px rgba(0, 0, 0, 0.18);
}
.b1 { width: 70px; height: 70px; top: 18%; left: 9%; }
.b2 { width: 150px; height: 150px; bottom: 10%; left: -60px; }
.b3 { width: 130px; height: 130px; top: 52%; right: -55px; }
.b4 { width: 200px; height: 200px; bottom: -90px; right: -60px; opacity: 0.7; }
</style>
