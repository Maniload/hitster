<template>
  <main
    class="isolate h-full overflow-hidden bg-linear-to-br from-pink-950 to-[#1a000c] text-mauve-50"
  >
    <!-- Clips the stripes itself, as a positioned main would keep the hidden Spotify player from loading -->
    <div class="fixed inset-0 -z-10 overflow-hidden">
      <div
        class="animate-stripes absolute -inset-x-120 inset-y-0 -skew-x-12 bg-[repeating-linear-gradient(90deg,var(--color-pink-700)_0_10rem,transparent_0_20rem)] opacity-15"
      />
    </div>
    <Suspense>
      <RouterView />
    </Suspense>
    <MenuMusic class="sr-only" />
  </main>
</template>

<script setup lang="ts">
import MenuMusic from "@/components/MenuMusic.vue";
</script>
