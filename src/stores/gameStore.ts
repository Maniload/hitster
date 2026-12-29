import database from "@/gameset_database.json";
import songs from "@/songs.json";
import { useMultiplayerStore } from "@/stores/multiplayerStore.ts";
import { type Platform, useSettingsStore } from "@/stores/settingsStore.ts";
import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";

export type Card = {
  id: number;
  cardSpotifyId: string;
  artist: string;
  title: string;
  year: number;
  verified: number;
  sources: Partial<Record<Platform, string>>;
};

type GameState =
  | { type: "idle"; next: () => void }
  | { type: "guessing"; activeCard: Card; next: () => void }
  | { type: "reveal"; activeCard: Card; next: () => void }
  | { type: "discard"; activeCard: Card; next: () => void }
  | { type: "turnOver"; next: () => void }
  | { type: "gameOver"; next: () => void };

type Player = {
  index: number;
  cards: Array<Card>;
  activeIndex: number;
  lives: number;
  score: number;
};

export const maxLives = 5;

function createPlayer(index: number): Player {
  return { index, cards: [], activeIndex: 0, lives: maxLives, score: 0 };
}

export const useGameStore = defineStore("game", () => {
  const settings = useSettingsStore();
  const multiplayer = useMultiplayerStore();

  const activeMenuIndex = ref(0);
  const selectedEditions = ref<Array<string>>([]);
  const activeEditionIndex = ref(0);
  const editionFilter = ref<"All" | "Playable" | "Favorites">("All");
  const yearRange = ref({ from: -Infinity, to: Infinity });
  const state = shallowRef<GameState>({ type: "idle", next: pullCard });
  const isMultiplayer = ref(false);
  // Played in the song list
  const playingSong = ref<Card | null>(null);

  const cardsById = computed(
    () =>
      new Map<string, Card>(
        songs
          .filter((song) => settings.platform in song.sources)
          .map((song) => [song.cardSpotifyId, song]),
      ),
  );
  const pulledIds = ref(new Set<number>());
  const selectedCards = computed(() => {
    const spotifyIds = new Set(
      database.gamesets
        .filter((gameset) => selectedEditions.value.includes(gameset.sku))
        .flatMap((gameset) => gameset.gameset_data.cards.map((card) => card.Spotify)),
    );

    return [...spotifyIds]
      .map((spotifyId) => cardsById.value.get(spotifyId))
      .filter((card) => card !== undefined);
  });
  const cardsInRange = computed(() =>
    selectedCards.value.filter(
      (card) => card.year >= yearRange.value.from && card.year <= yearRange.value.to,
    ),
  );
  const cardsAvailable = computed(() =>
    cardsInRange.value.filter((card) => !pulledIds.value.has(card.id)),
  );
  const players = ref([createPlayer(0)]);
  const currentPlayerIndex = ref(0);
  const round = ref(0);
  const currentPlayer = computed(() => players.value[currentPlayerIndex.value]!);
  const alivePlayers = computed(() => players.value.filter((player) => player.lives > 0));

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
    players.value = isMultiplayer.value
      ? multiplayer.players.flatMap((player, index) => (player ? [createPlayer(index)] : []))
      : [createPlayer(0)];
    currentPlayerIndex.value = 0;
    round.value = 0;
    state.value = { type: "idle", next: pullCard };

    if (!isMultiplayer.value) {
      pullCard();
    }
  }

  function pullCard() {
    if (state.value.type !== "idle") {
      return;
    }

    const pulledCard = nextCard.value;

    if (pulledCard === null) {
      return;
    }

    currentPlayer.value.activeIndex = Math.min(
      currentPlayer.value.activeIndex + 1,
      currentPlayer.value.cards.length,
    );
    currentPlayer.value.cards.splice(currentPlayer.value.activeIndex, 0, pulledCard);
    pulledIds.value.add(pulledCard.id);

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
      currentPlayer.value.cards[index] === undefined
    ) {
      return;
    }

    if (state.value.type === "guessing") {
      currentPlayer.value.cards.splice(currentPlayer.value.activeIndex, 1);
      currentPlayer.value.cards.splice(index, 0, state.value.activeCard);
    }

    currentPlayer.value.activeIndex = index;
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

    const cardBefore = currentPlayer.value.cards[currentPlayer.value.activeIndex - 1];
    const cardAfter = currentPlayer.value.cards[currentPlayer.value.activeIndex + 1];

    if (
      (cardBefore !== undefined && cardBefore.year > state.value.activeCard.year) ||
      (cardAfter !== undefined && cardAfter.year < state.value.activeCard.year)
    ) {
      currentPlayer.value.lives--;
      state.value = {
        type: "discard",
        activeCard: state.value.activeCard,
        next: removeCard,
      };
      return;
    }

    currentPlayer.value.score++;
    finishCard();
  }

  function removeCard() {
    if (state.value.type !== "discard") {
      return;
    }

    currentPlayer.value.cards.splice(currentPlayer.value.activeIndex, 1);
    currentPlayer.value.activeIndex = Math.min(
      currentPlayer.value.activeIndex,
      currentPlayer.value.cards.length - 1,
    );

    // The last player standing wins
    if (alivePlayers.value.length < Math.min(players.value.length, 2)) {
      state.value = { type: "gameOver", next: () => {} };
      return;
    }

    finishCard();
  }

  function finishCard() {
    state.value = isMultiplayer.value
      ? { type: "turnOver", next: endTurn }
      : { type: "idle", next: pullCard };
  }

  function endTurn() {
    if (state.value.type !== "turnOver") {
      return;
    }

    const nextPlayer =
      alivePlayers.value.find((player) => player.index > currentPlayer.value.index) ??
      alivePlayers.value[0]!;

    if (nextPlayer.index < currentPlayer.value.index) {
      round.value++;
    }

    currentPlayerIndex.value = players.value.indexOf(nextPlayer);
    state.value = { type: "idle", next: pullCard };
  }

  return {
    activeMenuIndex,
    selectedEditions,
    activeEditionIndex,
    editionFilter,
    yearRange,
    toggleEdition,
    startGame,
    state,
    cardsById,
    selectedCards,
    cardsInRange,
    cardsAvailable,
    isMultiplayer,
    playingSong,
    players,
    currentPlayer,
    round,
    alivePlayers,
    moveTo,
    nextCard,
  };
});
