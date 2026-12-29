<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 items-center justify-center gap-4">
      <div
        v-for="(player, index) of store.players"
        :key="index"
        :data-active="player && isActive(index) ? '' : undefined"
        :class="[
          'flex h-100 w-60 flex-col items-center outline-(--player-color) data-active:outline-8',
          player ? 'bg-black' : 'justify-center bg-black/40',
          playerColors[index],
        ]"
      >
        <template v-if="player">
          <div class="flex w-full flex-col items-center gap-2 bg-(--player-color) py-4">
            <span class="text-7xl">{{ player.emoji }}</span>
            <span class="text-2xl">Player {{ index + 1 }}</span>
          </div>
          <div class="grid w-full flex-1 grid-cols-3">
            <button
              v-for="emoji of emojis"
              :key="emoji"
              :data-selected="player.emoji === emoji ? '' : undefined"
              :class="[
                'cursor-pointer text-4xl',
                // Shadows in all four directions form an outline
                'data-selected:[filter:drop-shadow(0.17rem_0_var(--player-color))_drop-shadow(-0.17rem_0_var(--player-color))_drop-shadow(0_0.17rem_var(--player-color))_drop-shadow(0_-0.17rem_var(--player-color))]',
              ]"
              @click="selectEmoji(index, emoji)"
            >
              {{ emoji }}
            </button>
          </div>
        </template>
        <FontAwesomeIcon v-else :icon="faPlus" class="text-4xl" />
      </div>
    </div>
    <ControlsBar
      :action="canAddPlayer ? 'Join' : null"
      back
      :next="canContinue"
      :remove="playerCount > 0"
      :add-player="playerCount > 0 && canAddPlayer"
    />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { playSound } from "@/sounds.ts";
import { useGameStore } from "@/stores/gameStore.ts";
import { emojis, playerColors, useMultiplayerStore } from "@/stores/multiplayerStore.ts";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

const store = useMultiplayerStore();
const router = useRouter();

useGameStore().isMultiplayer = true;

const emojisPerRow = 3;

const playerCount = computed(() => store.players.filter((player) => player !== null).length);
const canAddPlayer = computed(() => playerCount.value < store.players.length);
const canContinue = computed(() => playerCount.value >= 2);

// Every controller edits one of its players at a time
const activePlayers = ref(new Map<number | null, number>());

useGamepad((button, controllerIndex) => {
  const index = getActivePlayer(controllerIndex);

  if (button === gamepadButtons.b) {
    playSound("cancel");
    store.players = store.players.map(() => null);
    router.push("/");
  } else if (button === gamepadButtons.plus) {
    if (canContinue.value) {
      playSound("fixed");
      router.push("/editions");
    }
  } else if (index === undefined) {
    if (button === gamepadButtons.a) {
      addPlayer(controllerIndex);
    }
  } else if (button === gamepadButtons.minus) {
    store.players[index] = null;
    playSound("checkOff");
  } else if (button === gamepadButtons.l || button === gamepadButtons.r) {
    switchPlayer(controllerIndex, button === gamepadButtons.l ? -1 : 1);
  } else {
    changeEmoji(index, button);
  }
});

function getOwnPlayers(controllerIndex: number | null) {
  return store.players.flatMap((player, index) =>
    player?.controllerIndex === controllerIndex ? [index] : [],
  );
}

function getActivePlayer(controllerIndex: number | null) {
  const ownPlayers = getOwnPlayers(controllerIndex);

  return (
    ownPlayers.find((index) => index === activePlayers.value.get(controllerIndex)) ?? ownPlayers[0]
  );
}

function isActive(index: number) {
  return getActivePlayer(store.players[index]!.controllerIndex) === index;
}

function addPlayer(controllerIndex: number | null) {
  const index = store.players.indexOf(null);

  if (index === -1) {
    return;
  }

  const emoji = emojis.find((emoji) => store.players.every((player) => player?.emoji !== emoji))!;

  store.players[index] = { controllerIndex, emoji };
  activePlayers.value.set(controllerIndex, index);
  playSound("checkOn");
}

function switchPlayer(controllerIndex: number | null, direction: number) {
  const ownPlayers = getOwnPlayers(controllerIndex);
  const player = ownPlayers[ownPlayers.indexOf(getActivePlayer(controllerIndex)!) + direction];

  if (player !== undefined) {
    activePlayers.value.set(controllerIndex, player);
    playSound("cursor");
  } else if (direction === 1) {
    addPlayer(controllerIndex);
  }
}

function changeEmoji(index: number, button: number) {
  const emojiIndex = emojis.indexOf(store.players[index]!.emoji);
  const column = emojiIndex % emojisPerRow;
  let emoji: string | undefined;

  if (button === gamepadButtons.left && column > 0) {
    emoji = emojis[emojiIndex - 1];
  } else if (button === gamepadButtons.right && column < emojisPerRow - 1) {
    emoji = emojis[emojiIndex + 1];
  } else if (button === gamepadButtons.up) {
    emoji = emojis[emojiIndex - emojisPerRow];
  } else if (button === gamepadButtons.down) {
    emoji = emojis[emojiIndex + emojisPerRow];
  }

  if (emoji !== undefined) {
    selectEmoji(index, emoji);
  }
}

function selectEmoji(index: number, emoji: string) {
  store.players[index]!.emoji = emoji;
  playSound("cursor");
}
</script>
