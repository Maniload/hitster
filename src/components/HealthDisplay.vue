<template>
  <div role="img" :aria-label="`${lives} / ${maxLives}`" class="flex gap-1">
    <FontAwesomeIcon
      v-for="life of maxLives"
      :key="life"
      :icon="faHeart"
      class="transition-colors duration-700"
      :class="life <= lives ? 'text-(--player-color)' : 'text-black'"
    />
  </div>
</template>

<script setup lang="ts">
import { maxLives } from "@/stores/gameStore.ts";
import { faHeart } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

defineProps<{ lives: number }>();
</script>
