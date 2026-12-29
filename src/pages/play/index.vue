<template>
  <div class="flex h-full flex-col" :class="playerColors[store.currentPlayer.index]">
    <div
      class="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between px-8 py-6 text-3xl"
    >
      <div class="relative">
        <AnimatePresence :initial="false">
          <Motion
            v-for="({ player, round }, index) of turns"
            :key="`${round}-${player.index}`"
            as="div"
            :initial="{ ...getRowPosition(index + 1), opacity: 0 }"
            :animate="{
              ...getRowPosition(index),
              opacity: index > 0 && player.lives === 0 ? 0.4 : 1,
            }"
            :exit="{ y: '-4rem' }"
            :transition="{ duration: 0.5, ease: 'easeInOut' }"
            class="absolute flex origin-top-left items-center gap-3"
            :class="playerColors[player.index]"
          >
            <span v-if="store.isMultiplayer">{{ multiplayer.players[player.index]?.emoji }}</span>
            <HealthDisplay :lives="player.lives" />
          </Motion>
        </AnimatePresence>
      </div>
      <ScoreDisplay :score="store.currentPlayer.score" />
    </div>
    <div class="grid flex-1 content-center justify-center">
      <Transition
        enter-from-class="translate-y-60 opacity-0"
        enter-active-class="transition duration-500 ease-in-out"
        leave-active-class="pointer-events-none transition duration-500 ease-in-out"
        leave-to-class="-translate-y-60 opacity-0"
      >
        <div
          :key="store.currentPlayer.index"
          class="group/timeline relative h-40 [grid-area:1/1]"
          :class="playerColors[store.currentPlayer.index]"
        >
          <Motion
            v-for="(card, index) of store.currentPlayer.cards"
            :key="card.id"
            as="div"
            :initial="{ scale: 0.5, opacity: 0, x: '0rem' }"
            :animate="
              isDiscarded(card)
                ? discardAnimation
                : {
                    scale: 1,
                    opacity: 1,
                    x: `${(index - store.currentPlayer.activeIndex) * 11}rem`,
                  }
            "
            :transition="{
              duration: 0.5,
              ease: 'easeInOut',
              x: { duration: 0.3, ease: 'easeOut' },
            }"
            :data-active="isActive(card) ? '' : undefined"
            :class="[
              'group absolute -left-20 size-40 cursor-pointer text-mauve-50 select-none perspective-midrange',
              'data-active:z-10',
              isDiscarded(card) &&
                (discardDirection === 1 ? 'origin-top-left' : 'origin-top-right'),
            ]"
            @animation-complete="
              $event === discardAnimation && isDiscarded(card) && store.state.next()
            "
            @click="index === store.currentPlayer.activeIndex ? store.state.next() : moveTo(index)"
          >
            <div
              class="size-full text-6xl transition-transform duration-700 transform-3d"
              :class="{ 'rotate-y-180': isGuessing(card) }"
            >
              <div
                class="absolute inset-0 grid place-content-center bg-black shadow-lg backface-hidden"
              >
                <div
                  class="absolute inset-0 bg-(--card-color) transition-[clip-path] duration-700 [clip-path:circle(71%)] group-data-active:[clip-path:circle(0%)]"
                />
                <span class="relative">{{ card.year }}</span>
              </div>
              <div
                class="absolute inset-0 grid rotate-y-180 place-content-center bg-black shadow-lg backface-hidden"
              >
                ?
              </div>
            </div>
            <span
              class="absolute bottom-full left-1/2 mb-5 w-max max-w-160 -translate-x-1/2 text-center text-3xl text-balance text-white opacity-0 transition-opacity"
              :class="{
                'group-hover:opacity-100': !isGuessing(card),
                'opacity-100 group-[:not(:hover)]:group-has-[.group:hover]/timeline:opacity-0':
                  !isGuessing(card) && index === store.currentPlayer.activeIndex,
              }"
              >{{ card.title }}</span
            >
            <span
              class="absolute top-full left-1/2 mt-5 w-max max-w-160 -translate-x-1/2 text-center text-3xl text-balance text-white opacity-0 transition-opacity"
              :class="{
                'group-hover:opacity-100': !isGuessing(card),
                'opacity-100 group-[:not(:hover)]:group-has-[.group:hover]/timeline:opacity-0':
                  !isGuessing(card) && index === store.currentPlayer.activeIndex,
              }"
              >{{ card.artist }}</span
            >
          </Motion>
        </div>
      </Transition>
      <SongPlayer
        v-if="currentCard"
        :song="currentCard"
        :active="activeCard !== null"
        class="sr-only"
      />
    </div>
    <div
      v-if="isMenuOpen || isGameOver"
      class="fixed inset-x-0 top-0 bottom-11 z-20 grid place-content-center gap-8 bg-black/60 text-center"
    >
      <span v-if="isGameOver" class="text-6xl">{{
        store.isMultiplayer ? `Player ${store.alivePlayers[0]!.index + 1} Wins` : "Game Over"
      }}</span>
      <RouterLink to="/" class="bg-black px-12 py-2 text-4xl outline-8 outline-pink-400">{{
        isGameOver ? "Main Menu" : "End Game"
      }}</RouterLink>
    </div>
    <ControlsBar
      :action="isMenuOpen || isGameOver ? 'Select' : action"
      :back="isMenuOpen && !isGameOver"
      :menu="!isGameOver"
    />
  </div>
</template>

<script setup lang="ts">
import { AnimatePresence, Motion } from "motion-v";
import { playSound } from "@/sounds.ts";
import { type Card, useGameStore } from "@/stores/gameStore.ts";
import { computed, ref, watch } from "vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import ControlsBar from "@/components/ControlsBar.vue";
import HealthDisplay from "@/components/HealthDisplay.vue";
import ScoreDisplay from "@/components/ScoreDisplay.vue";
import SongPlayer from "@/components/SongPlayer.vue";
import { playerColors, useMultiplayerStore } from "@/stores/multiplayerStore.ts";
import { useRouter } from "vue-router";

const store = useGameStore();
const multiplayer = useMultiplayerStore();
const router = useRouter();

// The current turn, followed by the next one of every other player
const turns = computed(() => {
  const currentIndex = store.players.indexOf(store.currentPlayer);

  return [
    ...store.players.slice(currentIndex).map((player) => ({ player, round: store.round })),
    ...store.players.slice(0, currentIndex).map((player) => ({ player, round: store.round + 1 })),
  ];
});

const isMenuOpen = ref(false);
const isGameOver = computed(() => store.state.type === "gameOver");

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

  if (store.state.type === "turnOver") {
    return "End Turn";
  }

  if (store.nextCard === null) {
    return null;
  }

  return store.isMultiplayer ? "Pull Card" : "Next card";
});

store.startGame();

useGamepad((button, gamepadIndex) => {
  if (isMenuOpen.value || isGameOver.value) {
    if (button === gamepadButtons.a) {
      playSound("fixed");
      router.push("/");
    } else if (
      !isGameOver.value &&
      (button === gamepadButtons.b || button === gamepadButtons.plus)
    ) {
      toggleMenu();
    }
  } else if (button === gamepadButtons.plus) {
    toggleMenu();
  } else if (!isTurnOf(gamepadIndex)) {
    return;
  } else if (button === gamepadButtons.left) {
    moveTo(store.currentPlayer.activeIndex - 1);
  } else if (button === gamepadButtons.right) {
    moveTo(store.currentPlayer.activeIndex + 1);
  } else if (button === gamepadButtons.a) {
    store.state.next();
  }
});

function getRowPosition(index: number) {
  return index === 0 ? { y: "0rem", scale: 1 } : { y: `${index * 2.25 + 0.7}rem`, scale: 0.6 };
}

function isTurnOf(gamepadIndex: number | null) {
  if (!store.isMultiplayer || gamepadIndex === null) {
    return true;
  }

  return multiplayer.players[store.currentPlayer.index]?.controllerIndex === gamepadIndex;
}

function toggleMenu() {
  isMenuOpen.value = !isMenuOpen.value;
  playSound(isMenuOpen.value ? "fixed" : "cancel");
}

function moveTo(index: number) {
  const previousIndex = store.currentPlayer.activeIndex;

  store.moveTo(index);

  if (store.currentPlayer.activeIndex !== previousIndex) {
    playSound("cursor");
  }
}

function getRandomDirection() {
  return Math.random() < 0.5 ? 1 : -1;
}

function isActive(card: Card) {
  return activeCard.value?.id === card.id;
}

function isDiscarded(card: Card) {
  return store.state.type === "discard" && isActive(card);
}

function isGuessing(card: Card) {
  return store.state.type === "guessing" && isActive(card);
}
</script>
