<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 flex-col items-center justify-center gap-4">
      <img :src="logo" alt="Hitster" class="w-100" />
      <div class="flex flex-col gap-4 text-center text-4xl">
        <RouterLink
          v-for="(item, index) of items"
          :key="item.to"
          :to="item.to"
          :data-active="activeIndex === index ? '' : undefined"
          class="bg-black px-12 py-2 outline-pink-400 data-active:outline-8"
          >{{ item.label }}</RouterLink
        >
      </div>
    </div>
    <ControlsBar action="Select" />
  </div>
</template>

<script setup lang="ts">
import logo from "@/assets/logo.png";
import ControlsBar from "@/components/ControlsBar.vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { playSound } from "@/sounds.ts";
import { useGameStore } from "@/stores/gameStore.ts";
import { storeToRefs } from "pinia";
import { watch } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();

const items = [
  { label: "Singleplayer", to: "/editions" },
  { label: "Multiplayer", to: "/multiplayer" },
  { label: "Settings", to: "/settings" },
] as const;
const store = useGameStore();
const { activeMenuIndex: activeIndex } = storeToRefs(store);

store.isMultiplayer = false;

watch(activeIndex, () => playSound("cursor"));

useGamepad((button) => {
  if (button === gamepadButtons.up) {
    activeIndex.value = Math.max(activeIndex.value - 1, 0);
  } else if (button === gamepadButtons.down) {
    activeIndex.value = Math.min(activeIndex.value + 1, items.length - 1);
  } else if (button === gamepadButtons.a) {
    playSound("fixed");
    router.push(items[activeIndex.value]!.to);
  }
});
</script>
