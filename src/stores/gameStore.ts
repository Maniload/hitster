import database from "@/gameset_database.json";
import songs from "@/songs.json";
import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";

export type Card = {
  spotifyId: string;
  artist: string;
  title: string;
  year: number;
  verified: number;
};

export const cardsById = new Map<string, Card>(songs.map((song) => [song.spotifyId, song]));

type GameState =
  | { type: "idle"; next: () => void }
  | { type: "guessing"; activeCard: Card; next: () => void }
  | { type: "reveal"; activeCard: Card; next: () => void }
  | { type: "discard"; activeCard: Card; next: () => void };

export const useGameStore = defineStore("game", () => {
  const selectedEditions = ref<Array<string>>([]);
  const activeEditionIndex = ref(0);
  const yearRange = ref({ from: -Infinity, to: Infinity });
  const state = shallowRef<GameState>({ type: "idle", next: pullCard });

  const pulledIds = ref(new Set<string>());
  const selectedCards = computed(() => {
    const spotifyIds = new Set(
      database.gamesets
        .filter((gameset) => selectedEditions.value.includes(gameset.sku))
        .flatMap((gameset) => gameset.gameset_data.cards.map((card) => card.Spotify)),
    );

    return [...spotifyIds]
      .map((spotifyId) => cardsById.get(spotifyId))
      .filter((card) => card !== undefined);
  });
  const cardsInRange = computed(() =>
    selectedCards.value.filter(
      (card) => card.year >= yearRange.value.from && card.year <= yearRange.value.to,
    ),
  );
  const cardsAvailable = computed(() =>
    cardsInRange.value.filter((card) => !pulledIds.value.has(card.spotifyId)),
  );
  const cardsPlayer = ref<Array<Card>>([]);
  const activeIndex = ref(0);

  const nextCard = computed(
    () => cardsAvailable.value[Math.floor(Math.random() * cardsAvailable.value.length)] ?? null,
  );

  function toggleEdition(sku: string) {
    yearRange.value = { from: -Infinity, to: Infinity };

    if (selectedEditions.value.includes(sku)) {
      selectedEditions.value = selectedEditions.value.filter((edition) => edition !== sku);
    } else {
      selectedEditions.value.push(sku);
    }
  }

  function startGame() {
    pulledIds.value = new Set();
    cardsPlayer.value = [];
    state.value = { type: "idle", next: pullCard };
    pullCard();
  }

  function pullCard() {
    if (state.value.type !== "idle") {
      return;
    }

    const pulledCard = nextCard.value;

    if (pulledCard === null) {
      return;
    }

    activeIndex.value = Math.floor(cardsPlayer.value.length / 2);
    cardsPlayer.value.splice(activeIndex.value, 0, pulledCard);
    pulledIds.value.add(pulledCard.spotifyId);

    state.value = {
      type: "guessing",
      activeCard: pulledCard,
      next: lockInGuess,
    };
  }

  function moveTo(index: number) {
    if (
      state.value.type === "reveal" ||
      state.value.type === "discard" ||
      cardsPlayer.value[index] === undefined
    ) {
      return;
    }

    if (state.value.type === "guessing") {
      cardsPlayer.value.splice(activeIndex.value, 1);
      cardsPlayer.value.splice(index, 0, state.value.activeCard);
    }

    activeIndex.value = index;
  }

  function lockInGuess() {
    if (state.value.type !== "guessing") {
      return;
    }

    state.value = {
      type: "reveal",
      activeCard: state.value.activeCard,
      next: validateGuess,
    };
  }

  function validateGuess() {
    if (state.value.type !== "reveal") {
      return;
    }

    const cardBefore = cardsPlayer.value[activeIndex.value - 1];
    const cardAfter = cardsPlayer.value[activeIndex.value + 1];

    if (
      (cardBefore !== undefined && cardBefore.year > state.value.activeCard.year) ||
      (cardAfter !== undefined && cardAfter.year < state.value.activeCard.year)
    ) {
      state.value = {
        type: "discard",
        activeCard: state.value.activeCard,
        next: removeCard,
      };
      return;
    }

    state.value = {
      type: "idle",
      next: pullCard,
    };
  }

  function removeCard() {
    if (state.value.type !== "discard") {
      return;
    }

    cardsPlayer.value.splice(activeIndex.value, 1);
    activeIndex.value = Math.min(activeIndex.value, cardsPlayer.value.length - 1);

    state.value = {
      type: "idle",
      next: pullCard,
    };
  }

  return {
    selectedEditions,
    activeEditionIndex,
    yearRange,
    toggleEdition,
    startGame,
    state,
    selectedCards,
    cardsInRange,
    cardsAvailable,
    cardsPlayer,
    activeIndex,
    moveTo,
    nextCard,
  };
});
