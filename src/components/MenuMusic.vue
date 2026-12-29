<template>
  <YoutubeEmbed
    ref="embed"
    :track-id="trackId"
    :active="active"
    :volume="getGain(settings.musicVolume) * 100"
    @ended="playNext"
  />
</template>

<script setup lang="ts">
import YoutubeEmbed from "@/components/YoutubeEmbed.vue";
import { useGamepad } from "@/composables/useGamepad.ts";
import songs from "@/songs.json";
import { useGameStore } from "@/stores/gameStore.ts";
import { getGain, useSettingsStore } from "@/stores/settingsStore.ts";
import { computed, ref, useTemplateRef } from "vue";
import { useRoute } from "vue-router";

const store = useGameStore();
const settings = useSettingsStore();
const route = useRoute();

const tracks = songs.flatMap(({ sources }) => ("youtube" in sources ? [sources.youtube] : []));
const trackId = ref("");
playNext();

const active = computed(() => route.path !== "/play" && store.playingSong === null);

// Browsers may block music until the first input
const embed = useTemplateRef("embed");
useGamepad(resume);
window.addEventListener("click", resume);

function resume() {
  if (active.value) {
    embed.value?.play();
  }
}

function playNext() {
  const otherTracks = tracks.filter((track) => track !== trackId.value);

  trackId.value = otherTracks[Math.floor(Math.random() * otherTracks.length)]!;
}
</script>
