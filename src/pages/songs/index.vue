<template>
  <div class="flex h-full flex-col">
    <div
      ref="scroller"
      class="relative min-h-0 flex-1 overflow-y-auto px-16 py-8 [scrollbar-width:none]"
    >
      <ul ref="list" class="flex flex-col gap-1 text-xl">
        <li
          v-for="(song, index) of songs"
          :key="song.id"
          v-memo="[index === activeIndex, song.id === store.playingSong?.id]"
          :data-active="index === activeIndex ? '' : undefined"
          :data-playing="song.id === store.playingSong?.id ? '' : undefined"
          :class="[
            'grid cursor-pointer grid-cols-2 gap-8 bg-black px-6 py-2',
            'outline-pink-400 data-active:z-10 data-active:outline-8 data-playing:bg-pink-700',
          ]"
          @click="toggleSong(index)"
        >
          <span class="flex items-center gap-4">
            <FontAwesomeIcon
              :icon="faCircleCheck"
              class="text-base text-pink-400"
              :class="{ invisible: !song.verified }"
            />
            {{ song.artist }}
          </span>
          <span>{{ song.title }}</span>
        </li>
      </ul>
    </div>
    <SongPlayer v-if="store.playingSong" :song="store.playingSong" active class="sr-only" />
    <ControlsBar :action="action" back />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import SongPlayer from "@/components/SongPlayer.vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { useSmoothScroll } from "@/composables/useSmoothScroll.ts";
import { playSound } from "@/sounds.ts";
import { useGameStore } from "@/stores/gameStore.ts";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { computed, onUnmounted, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";

const store = useGameStore();
const router = useRouter();

const songs = [...store.cardsInRange].sort(
  (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
);

const activeIndex = ref(0);

const action = computed(() => {
  const song = songs[activeIndex.value];

  if (song === undefined) {
    return null;
  }

  return song.id === store.playingSong?.id ? "Stop" : "Play";
});

const scroller = useTemplateRef("scroller");
const list = useTemplateRef("list");
const smoothScroll = useSmoothScroll();

onUnmounted(() => (store.playingSong = null));

useGamepad((button) => {
  if (button === gamepadButtons.up) {
    moveTo(activeIndex.value - 1);
  } else if (button === gamepadButtons.down) {
    moveTo(activeIndex.value + 1);
  } else if (button === gamepadButtons.a) {
    toggleSong(activeIndex.value);
  } else if (button === gamepadButtons.b) {
    playSound("cancel");
    router.push({ path: "/years", query: { row: "songs" } });
  }
});

function moveTo(index: number) {
  if (songs[index] === undefined) {
    return;
  }

  activeIndex.value = index;
  playSound("cursor");

  const { clientHeight, scrollHeight } = scroller.value!;
  const { offsetTop, offsetHeight } = list.value!.children[index] as HTMLElement;
  const target = offsetTop + offsetHeight / 2 - clientHeight / 2;

  smoothScroll(
    scroller.value!,
    "scrollTop",
    Math.min(Math.max(target, 0), scrollHeight - clientHeight),
  );
}

function toggleSong(index: number) {
  const song = songs[index];

  if (song === undefined) {
    return;
  }

  activeIndex.value = index;
  store.playingSong = song.id === store.playingSong?.id ? null : song;
  playSound(store.playingSong === null ? "checkOff" : "checkOn");
}
</script>
