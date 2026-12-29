import { defineStore } from "pinia";
import { ref } from "vue";

type Player = {
  // Null for the keyboard
  controllerIndex: number | null;
  emoji: string;
};

export const playerColors = [
  "[--player-color:var(--color-pink-600)] [--card-color:var(--color-pink-700)]",
  "[--player-color:var(--color-blue-600)] [--card-color:var(--color-blue-700)]",
  "[--player-color:var(--color-orange-500)] [--card-color:var(--color-orange-600)]",
  "[--player-color:var(--color-purple-600)] [--card-color:var(--color-purple-700)]",
];

export const emojis = [..."🦊🐸🐼🦄🐙🦁🐵🐧🐱🐶👽🤖👻🎃🤠"];

export const useMultiplayerStore = defineStore("multiplayer", () => {
  const players = ref<Array<Player | null>>(playerColors.map(() => null));

  return { players };
});
