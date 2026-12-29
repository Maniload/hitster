<template>
  <div>
    <div ref="iframe" />
  </div>
</template>

<script setup lang="ts">
import { useYoutubeIframeApi, type YoutubePlayer } from "@/composables/useYoutubeIframeApi.ts";
import { onUnmounted, shallowRef, useTemplateRef, watch } from "vue";

const props = withDefaults(
  defineProps<{
    trackId: string;
    active: boolean;
    volume?: number;
  }>(),
  { volume: 100 },
);

const emit = defineEmits<{ ended: [] }>();

defineExpose({ play: () => player.value?.playVideo() });

const youtubeIframeApi = useYoutubeIframeApi();
const iframe = useTemplateRef("iframe");
const player = shallowRef<YoutubePlayer | null>(null);

watch([youtubeIframeApi, iframe], () => {
  if (youtubeIframeApi.value === null || iframe.value === null || player.value !== null) {
    return;
  }

  const newPlayer = new youtubeIframeApi.value.Player(iframe.value, {
    videoId: props.trackId,
    events: {
      // The player has no methods before it is ready
      onReady: () => {
        player.value = newPlayer;
        newPlayer.setVolume(props.volume);
        loadTrack();
      },
      onStateChange: ({ data }) => {
        if (data === 0) {
          emit("ended");
        }
      },
      // The video is not available
      onError: () => emit("ended"),
    },
  });
});

watch(() => props.trackId, loadTrack);

watch(
  () => props.active,
  (active) => (active ? player.value?.playVideo() : player.value?.pauseVideo()),
);

watch(
  () => props.volume,
  (volume) => player.value?.setVolume(volume),
);

onUnmounted(() => {
  player.value?.destroy();
});

function loadTrack() {
  if (props.active) {
    player.value?.loadVideoById(props.trackId);
  } else {
    player.value?.cueVideoById(props.trackId);
  }
}
</script>
