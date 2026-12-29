<template>
  <component
    :is="embeds[settings.platform]"
    :track-id="song.sources[settings.platform]!"
    :active="active"
  />
</template>

<script setup lang="ts">
import SpotifyEmbed from "@/components/SpotifyEmbed.vue";
import YoutubeEmbed from "@/components/YoutubeEmbed.vue";
import type { Card } from "@/stores/gameStore.ts";
import { useSettingsStore } from "@/stores/settingsStore.ts";

defineProps<{
  song: Card;
  active: boolean;
}>();

const settings = useSettingsStore();

const embeds = { spotify: SpotifyEmbed, youtube: YoutubeEmbed };
</script>
