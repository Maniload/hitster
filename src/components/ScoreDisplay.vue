<template>
  <span class="flex items-center gap-2">
    {{ score }}
    <FontAwesomeIcon :icon="faLayerGroup" class="text-(--player-color)" />
  </span>
</template>

<script setup lang="ts">
import { faLayerGroup } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

defineProps<{ score: number }>();
</script>
