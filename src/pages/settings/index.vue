<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 flex-col justify-center gap-4 px-16 text-xl">
      <div
        v-for="(row, index) of rows"
        :key="row.name"
        :data-active="activeIndex === index ? '' : undefined"
        class="flex justify-between bg-black px-6 py-2 outline-pink-400 data-active:outline-8"
      >
        {{ row.label }}
        <span class="flex gap-4">
          <button
            class="cursor-pointer"
            :class="{ invisible: !row.previous }"
            @click="changeSetting(index, 'previous')"
          >
            ‹
          </button>
          <span class="w-28 text-center">
            <!-- As wide as three digits -->
            <TabularNumber
              v-if="typeof row.value === 'number'"
              :value="row.value"
              class="mx-auto block w-[1.8em] text-right"
            />
            <template v-else>{{ row.value }}</template>
          </span>
          <button
            class="cursor-pointer"
            :class="{ invisible: !row.next }"
            @click="changeSetting(index, 'next')"
          >
            ›
          </button>
        </span>
      </div>
    </div>
    <ControlsBar :action="null" back />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import TabularNumber from "@/components/TabularNumber.vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { playSound } from "@/sounds.ts";
import { useSettingsStore } from "@/stores/settingsStore.ts";
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";

const store = useSettingsStore();
const router = useRouter();

const volumes = Array.from({ length: 11 }, (_, index) => ({
  value: index * 10,
  label: index * 10,
}));

const settings = [
  {
    name: "soundVolume",
    label: "Sound Effects",
    options: volumes,
  },
  {
    name: "musicVolume",
    label: "Menu Music",
    options: volumes,
  },
  {
    name: "platform",
    label: "Music Source",
    options: [
      { value: "spotify", label: "Spotify" },
      { value: "youtube", label: "YouTube" },
    ],
  },
  {
    name: "controller",
    label: "Controller",
    options: [
      { value: "nintendo", label: "Nintendo" },
      { value: "playstation", label: "PlayStation" },
    ],
  },
  {
    name: "directionalButtons",
    label: "Use Directional Buttons",
    options: [
      { value: false, label: "Off" },
      { value: true, label: "On" },
    ],
  },
] as const;

const activeIndex = ref(0);
const rows = computed(() =>
  settings.map(({ name, label, options }) => {
    const optionIndex = options.findIndex(({ value }) => value === store[name]);

    return {
      name,
      label,
      value: options[optionIndex]!.label,
      previous: options[optionIndex - 1],
      next: options[optionIndex + 1],
    };
  }),
);

watch(activeIndex, () => playSound("cursor"));
watch(
  () => settings.map(({ name }) => store[name]),
  () => playSound("scrollbar"),
);

useGamepad((button) => {
  if (button === gamepadButtons.up) {
    activeIndex.value = Math.max(activeIndex.value - 1, 0);
  } else if (button === gamepadButtons.down) {
    activeIndex.value = Math.min(activeIndex.value + 1, settings.length - 1);
  } else if (button === gamepadButtons.left) {
    changeSetting(activeIndex.value, "previous");
  } else if (button === gamepadButtons.right) {
    changeSetting(activeIndex.value, "next");
  } else if (button === gamepadButtons.b) {
    playSound("cancel");
    router.push("/");
  }
});

function changeSetting(index: number, direction: "previous" | "next") {
  const row = rows.value[index]!;

  activeIndex.value = index;

  if (row[direction] !== undefined) {
    store.$patch({ [row.name]: row[direction].value });
  }
}
</script>
