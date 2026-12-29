<template>
  <!-- Fredoka has no tabular figures, so every digit gets the width of the widest one -->
  <span>
    <span
      v-for="(digit, index) of String(value)"
      :key="index"
      class="inline-block w-[0.6em] text-center"
      >{{ digit }}</span
    >
  </span>
</template>

<script setup lang="ts">
defineProps<{ value: number }>();
</script>
