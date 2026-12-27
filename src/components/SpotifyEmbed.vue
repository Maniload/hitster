<template>
  <div>
    <div ref="iframe" />
  </div>
</template>

<script setup lang="ts">
import { type EmbedController, useSpotifyIframeApi } from "@/composables/useSpotifyIframeApi.ts";
import { onUnmounted, shallowRef, useTemplateRef, watch } from "vue";

const props = defineProps<{
  trackId: string;
  active: boolean;
}>();

const spotifyIframeApi = useSpotifyIframeApi();
const iframe = useTemplateRef("iframe");
const controller = shallowRef<EmbedController | null>(null);

watch([spotifyIframeApi, iframe], () => {
  if (spotifyIframeApi.value === null || iframe.value === null || controller.value !== null) {
    return;
  }

  const uri = `spotify:track:${props.trackId}`;

  spotifyIframeApi.value.createController(iframe.value, { uri, height: 256 }, (c) => {
    controller.value = c;

    c.addListener("ready", () => {
      if (props.active) {
        c.play();
      }
    });
  });
});

watch(
  () => props.trackId,
  (trackId) => {
    controller.value?.loadUri(`spotify:track:${trackId}`);

    if (props.active) {
      controller.value?.play();
    }
  },
);

watch(
  () => props.active,
  (active) => (active ? controller.value?.play() : controller.value?.pause()),
);

onUnmounted(() => {
  controller.value?.destroy();
});
</script>
