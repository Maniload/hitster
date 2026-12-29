<template>
  <div class="flex h-full flex-col">
    <div class="flex min-h-0 flex-1 flex-col justify-center px-16">
      <div role="img" aria-label="Songs per year" class="mb-4 flex gap-0.5">
        <div v-for="{ year, count } of songsPerYear" :key="year" class="min-w-0 flex-1">
          <div class="flex h-56 items-end">
            <div
              class="w-full bg-pink-600"
              :class="{ 'opacity-30': year < from || year > to }"
              :style="{ height: `${(count / maxCount) * 100}%` }"
            />
          </div>
          <div
            class="mt-1 h-1"
            :class="{ 'bg-mauve-50': year >= from && year <= to, '-mr-0.5': year < to }"
          />
          <div class="mt-1 flex h-6 justify-center text-base">
            <span v-if="year % 10 === 0" class="opacity-60">{{ year }}</span>
          </div>
        </div>
      </div>
      <div v-if="years.length > 0" class="flex flex-col gap-4 text-xl">
        <div
          v-for="row of yearRows"
          :key="row.name"
          :data-active="activeRow === row.name ? '' : undefined"
          class="flex justify-between bg-black px-6 py-2 outline-pink-400 data-active:outline-8"
        >
          {{ row.label }}
          <span class="flex gap-4">
            <button
              class="cursor-pointer"
              :class="{ invisible: !row.hasPrevious }"
              @click="changeYear(row.name, -1)"
            >
              ‹
            </button>
            <TabularNumber :value="row.year" class="w-12" />
            <button
              class="cursor-pointer"
              :class="{ invisible: !row.hasNext }"
              @click="changeYear(row.name, 1)"
            >
              ›
            </button>
          </span>
        </div>
        <RouterLink
          to="/songs"
          :data-active="activeRow === 'songs' ? '' : undefined"
          class="flex justify-between bg-black px-6 py-2 outline-pink-400 data-active:outline-8"
        >
          Song List
          <span class="flex gap-4">
            <TabularNumber :value="store.cardsInRange.length" class="w-12 text-right" />
            <span>›</span>
          </span>
        </RouterLink>
      </div>
    </div>
    <RouterLink
      to="/play"
      :data-active="activeRow === 'play' ? '' : undefined"
      :class="[
        'my-4 self-center bg-pink-700 px-12 py-2 text-4xl',
        'outline-pink-400 data-active:outline-8',
        { invisible: store.selectedCards.length === 0 },
      ]"
      >Play</RouterLink
    >
    <ControlsBar :action="action" back :reset="canReset" />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import TabularNumber from "@/components/TabularNumber.vue";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { playSound } from "@/sounds.ts";
import { useGameStore } from "@/stores/gameStore.ts";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

const store = useGameStore();
const router = useRouter();

const years = store.selectedCards.map((card) => card.year);
const firstYear = Math.min(...years);
const lastYear = Math.max(...years);
const songsPerYear = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => ({
  year: firstYear + index,
  count: years.filter((year) => year === firstYear + index).length,
}));
const yearsWithSongs = songsPerYear.filter(({ count }) => count > 0).map(({ year }) => year);
const maxCount = Math.max(...songsPerYear.map(({ count }) => count));

const from = computed(() => Math.max(store.yearRange.from, firstYear));
const to = computed(() => Math.min(store.yearRange.to, lastYear));
const rows = ["from", "to", "songs", "play"] as const;
const activeRow = ref<(typeof rows)[number]>(useRoute().query.row === "songs" ? "songs" : "from");
const action = computed(() => {
  if (activeRow.value === "songs") {
    return "Go to Song List";
  }

  return activeRow.value === "play" ? "Play" : null;
});
const canReset = computed(
  () =>
    (activeRow.value === "from" && from.value !== firstYear) ||
    (activeRow.value === "to" && to.value !== lastYear),
);
const yearRows = computed(() =>
  [
    { name: "from" as const, label: "From", year: from.value },
    { name: "to" as const, label: "To", year: to.value },
  ].map((row) => ({
    ...row,
    hasPrevious: getYear(row.name, -1) !== null,
    hasNext: getYear(row.name, 1) !== null,
  })),
);

watch(activeRow, () => playSound("cursor"));
watch([from, to], () => playSound("scrollbar"));

useGamepad((button) => {
  if (button === gamepadButtons.up || button === gamepadButtons.down) {
    const direction = button === gamepadButtons.up ? -1 : 1;

    activeRow.value = rows[rows.indexOf(activeRow.value) + direction] ?? activeRow.value;
  } else if (button === gamepadButtons.left || button === gamepadButtons.right) {
    if (activeRow.value === "from" || activeRow.value === "to") {
      changeYear(activeRow.value, button === gamepadButtons.left ? -1 : 1);
    }
  } else if (button === gamepadButtons.a) {
    if (activeRow.value === "songs") {
      playSound("fixed");
      router.push("/songs");
    } else if (activeRow.value === "play" && store.selectedCards.length > 0) {
      playSound("fixed");
      router.push("/play");
    }
  } else if (button === gamepadButtons.minus) {
    if (activeRow.value === "from") {
      store.yearRange.from = -Infinity;
    } else if (activeRow.value === "to") {
      store.yearRange.to = Infinity;
    }
  } else if (button === gamepadButtons.b) {
    playSound("cancel");
    router.push("/editions");
  }
});

function getYear(row: "from" | "to", direction: number) {
  const year =
    yearsWithSongs[yearsWithSongs.indexOf(row === "from" ? from.value : to.value) + direction];

  if (year === undefined || (row === "from" ? year > to.value : year < from.value)) {
    return null;
  }

  return year;
}

function changeYear(row: "from" | "to", direction: number) {
  activeRow.value = row;
  store.yearRange[row] = getYear(row, direction) ?? store.yearRange[row];
}
</script>
