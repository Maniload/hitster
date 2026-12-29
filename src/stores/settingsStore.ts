import { defineStore } from "pinia";
import { ref, watch } from "vue";

export type Platform = "spotify" | "youtube";
export type Controller = "nintendo" | "playstation";

// Every step of 10 changes the volume by 3 decibels
export function getGain(volume: number) {
  return volume === 0 ? 0 : 10 ** (((volume - 100) * 0.3) / 20);
}

export const useSettingsStore = defineStore("settings", () => {
  const soundVolume = ref(Number(localStorage.getItem("soundVolume") ?? 100));
  // Relative to the music while playing
  const musicVolume = ref(Number(localStorage.getItem("musicVolume") ?? 80));
  const platform = ref((localStorage.getItem("platform") ?? "spotify") as Platform);
  const controller = ref((localStorage.getItem("controller") ?? "nintendo") as Controller);
  const directionalButtons = ref(localStorage.getItem("directionalButtons") !== "false");
  const favoriteEditions = ref<Array<string>>(
    JSON.parse(localStorage.getItem("favoriteEditions") ?? "[]"),
  );

  watch(soundVolume, (volume) => localStorage.setItem("soundVolume", String(volume)));
  watch(musicVolume, (volume) => localStorage.setItem("musicVolume", String(volume)));
  watch(platform, (platform) => localStorage.setItem("platform", platform));
  watch(controller, (controller) => localStorage.setItem("controller", controller));
  watch(directionalButtons, (enabled) =>
    localStorage.setItem("directionalButtons", String(enabled)),
  );
  watch(favoriteEditions, (editions) =>
    localStorage.setItem("favoriteEditions", JSON.stringify(editions)),
  );

  return { soundVolume, musicVolume, platform, controller, directionalButtons, favoriteEditions };
});
