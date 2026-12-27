<template>
  <div class="flex h-full flex-col">
    <div class="grid flex-1 content-center justify-center">
      <div class="group/timeline relative h-40">
        <Motion
          v-for="(card, index) of store.cardsPlayer"
          :key="card.spotifyId"
          as="div"
          :initial="{ scale: 0.5, opacity: 0, x: '0rem' }"
          :animate="
            isDiscarded(card)
              ? discardAnimation
              : { scale: 1, opacity: 1, x: `${(index - store.activeIndex) * 11}rem` }
          "
          :transition="{
            duration: 0.5,
            ease: 'easeInOut',
            x: { duration: 0.3, ease: 'easeOut' },
          }"
          :data-active="isActive(card) ? '' : undefined"
          :class="[
            'group absolute -left-20 grid size-40 cursor-pointer place-content-center bg-black text-mauve-50 shadow-lg select-none',
            'data-active:z-10',
            isDiscarded(card) && (discardDirection === 1 ? 'origin-top-left' : 'origin-top-right'),
          ]"
          @animation-complete="
            $event === discardAnimation && isDiscarded(card) && store.state.next()
          "
          @click="index === store.activeIndex ? store.state.next() : store.moveTo(index)"
        >
          <div
            class="absolute inset-0 bg-pink-700 transition-[clip-path] duration-700 [clip-path:circle(71%)] group-data-active:[clip-path:circle(0%)]"
          />
          <span class="relative text-6xl">{{ isGuessing(card) ? "?" : card.year }}</span>
          <span
            class="absolute bottom-full left-1/2 mb-5 w-max max-w-160 -translate-x-1/2 text-center text-3xl text-balance text-white opacity-0 transition-opacity"
            :class="{
              'group-hover:opacity-100': !isGuessing(card),
              'opacity-100 group-[:not(:hover)]:group-has-[.group:hover]/timeline:opacity-0':
                !isGuessing(card) && index === store.activeIndex,
            }"
            >{{ card.title }}</span
          >
          <span
            class="absolute top-full left-1/2 mt-5 w-max max-w-160 -translate-x-1/2 text-center text-3xl text-balance text-white opacity-0 transition-opacity"
            :class="{
              'group-hover:opacity-100': !isGuessing(card),
              'opacity-100 group-[:not(:hover)]:group-has-[.group:hover]/timeline:opacity-0':
                !isGuessing(card) && index === store.activeIndex,
            }"
            >{{ card.artist }}</span
          >
        </Motion>
      </div>
      <SpotifyEmbed
        v-if="currentCard"
        :track-id="currentCard.spotifyId"
        :active="activeCard !== null"
        class="sr-only"
      />
    </div>
    <ControlsBar :action="action" />
  </div>
</template>

<script setup lang="ts">
import { Motion } from "motion-v";
import { type Card, useGameStore } from "@/stores/gameStore.ts";
import { computed, ref, watch } from "vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import ControlsBar from "@/components/ControlsBar.vue";
import SpotifyEmbed from "@/components/SpotifyEmbed.vue";

const store = useGameStore();

const activeCard = computed(() => ("activeCard" in store.state ? store.state.activeCard : null));

const discardDirection = ref(getRandomDirection());
watch(activeCard, () => (discardDirection.value = getRandomDirection()));

// Swings from one of its top corners, then lets go
const discardAnimation = computed(() => ({
  scale: 1,
  opacity: 1,
  rotate: [0, 35, 12, 27, 19, 50].map((angle) => angle * discardDirection.value),
  y: ["0vh", "0vh", "100vh"],
  transition: {
    duration: 1.7,
    rotate: {
      duration: 1.7,
      times: [0, 0.2, 0.36, 0.5, 0.62, 1],
      ease: ["easeIn", "easeInOut", "easeInOut", "easeInOut", "easeIn"],
    },
    y: { duration: 1.7, times: [0, 0.62, 1], ease: ["linear", "easeIn"] },
  },
}));

// The next card is already loaded while idle, so it plays right after pulling it
const currentCard = computed(() => activeCard.value ?? store.nextCard);

const action = computed(() => {
  if (store.state.type === "guessing") {
    return "Reveal";
  }

  if (store.state.type === "reveal") {
    return "Validate";
  }

  return store.nextCard === null ? null : "Next card";
});

store.startGame();

useGamepad((button) => {
  if (button === gamepadButtons.left) {
    store.moveTo(store.activeIndex - 1);
  } else if (button === gamepadButtons.right) {
    store.moveTo(store.activeIndex + 1);
  } else if (button === gamepadButtons.a) {
    store.state.next();
  }
});

function getRandomDirection() {
  return Math.random() < 0.5 ? 1 : -1;
}

function isActive(card: Card) {
  return activeCard.value?.spotifyId === card.spotifyId;
}

function isDiscarded(card: Card) {
  return store.state.type === "discard" && isActive(card);
}

function isGuessing(card: Card) {
  return store.state.type === "guessing" && isActive(card);
}
</script>
