<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 flex-col">
      <!-- As tall as the country bar and its gap, so the editions are centered -->
      <div class="grow basis-15" />
      <div ref="scroller" class="flex overflow-x-auto px-[50%] py-2 [scrollbar-width:none]">
        <div class="flex shrink-0 flex-col gap-4">
          <div ref="editionRow" class="flex gap-4">
            <button
              v-for="(edition, index) of editions"
              :key="edition.sku"
              :data-active="activeRow === 'editions' && activeIndex === index ? '' : undefined"
              :data-selected="store.selectedEditions.includes(edition.sku) ? '' : undefined"
              :class="[
                'group flex aspect-3/4 w-60 shrink-0 cursor-pointer flex-col items-center text-xl text-mauve-50',
                'outline-pink-400 data-active:outline-8 data-selected:bg-pink-700',
              ]"
              @click="selectEdition(index)"
            >
              <img
                v-if="edition.box"
                :src="edition.box"
                alt=""
                loading="lazy"
                class="mt-4 mb-2 h-44 w-52 translate-y-1/2 object-contain transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-data-active:translate-y-0 group-data-selected:translate-y-0"
              />
              <div class="relative flex w-full flex-1 flex-col items-center gap-2 bg-black p-4">
                <span :class="edition.box ? 'mb-auto' : 'my-auto text-2xl'">{{
                  edition.name
                }}</span>
                <span class="flex gap-2 text-base">
                  <span
                    v-if="edition.verifiedCount > 0"
                    class="flex items-center gap-1 text-pink-400"
                  >
                    <VerifiedIcon />
                    {{ edition.verifiedCount }}
                  </span>
                  <span
                    v-if="edition.verifiedCount < edition.totalCount"
                    class="flex items-center gap-1 opacity-60"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 640 640"
                      class="size-5 fill-current"
                    >
                      <!--!Font Awesome Free v7.3.1 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.-->
                      <path
                        d="M532 71C539.6 77.1 544 86.3 544 96L544 400C544 444.2 501 480 448 480C395 480 352 444.2 352 400C352 355.8 395 320 448 320C459.2 320 470 321.6 480 324.6L480 207.9L256 257.7L256 464C256 508.2 213 544 160 544C107 544 64 508.2 64 464C64 419.8 107 384 160 384C171.2 384 182 385.6 192 388.6L192 160C192 145 202.4 132 217.1 128.8L505.1 64.8C514.6 62.7 524.5 65 532.1 71.1z"
                      />
                    </svg>
                    {{
                      edition.playableCount === edition.totalCount
                        ? edition.totalCount
                        : `${edition.playableCount} / ${edition.totalCount}`
                    }}</span
                  >
                </span>
              </div>
            </button>
          </div>
          <div class="flex gap-4">
            <button
              v-for="(country, index) of countries"
              :key="country.name"
              :data-active="
                activeRow === 'countries' && activeCountryIndex === index ? '' : undefined
              "
              :style="{
                width: `calc(${country.editionCount} * 15rem + ${country.editionCount - 1}rem)`,
              }"
              :class="[
                'flex shrink-0 cursor-pointer items-center justify-center bg-black py-2 text-xl text-mauve-50',
                'outline-pink-400 data-active:outline-8',
              ]"
              @click="moveToCountry(index)"
            >
              <span
                class="sticky -inset-x-30 flex w-60 min-w-max items-center justify-center gap-2"
              >
                <span
                  v-for="flag of flags[country.name]"
                  :key="flag"
                  :class="['fi outline-2 outline-white', `fi-${flag}`]"
                />
                {{ country.name }}
              </span>
            </button>
          </div>
        </div>
      </div>
      <div class="flex grow basis-0 items-center justify-center">
        <RouterLink
          to="/years"
          :data-active="activeRow === 'play' ? '' : undefined"
          :class="[
            '-translate-y-1 bg-pink-700 px-6 py-1 text-2xl',
            'outline-pink-400 data-active:outline-8',
            { invisible: store.selectedCards.length === 0 },
          ]"
          >Next</RouterLink
        >
      </div>
    </div>
    <ControlsBar :action="action" :reset="store.selectedEditions.length > 0" />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import VerifiedIcon from "@/components/VerifiedIcon.vue";
import database from "@/gameset_database.json";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { useSmoothScroll } from "@/composables/useSmoothScroll.ts";
import { cardsById, useGameStore } from "@/stores/gameStore.ts";
import { storeToRefs } from "pinia";
import { computed, onMounted, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import "flag-icons/css/flag-icons.min.css";

const store = useGameStore();
const router = useRouter();

// Shown first, last entry leads
const pinnedCountries = ["Germany", "Global"];

const boxes = import.meta.glob<string>("@/assets/boxes/*.webp", {
  eager: true,
  import: "default",
});

const editions = database.gamesets
  // Same songs as aaae0009
  .filter((gameset) => gameset.sku !== "aaae0014")
  .map((gameset) => ({
    sku: gameset.sku,
    box: boxes[`/src/assets/boxes/${gameset.sku}.webp`],
    name: gameset.gameset_data.gameset_name,
    country: gameset.gameset_data.gameset_language.trim(),
    playableCount: gameset.gameset_data.cards.filter((card) => cardsById.has(card.Spotify)).length,
    verifiedCount: gameset.gameset_data.cards.filter(
      (card) => cardsById.get(card.Spotify)?.verified,
    ).length,
    totalCount: gameset.gameset_data.cards.length,
  }))
  .filter((edition) => edition.playableCount >= edition.totalCount * 0.8)
  .sort(
    (a, b) =>
      pinnedCountries.indexOf(b.country) - pinnedCountries.indexOf(a.country) ||
      a.country.localeCompare(b.country) ||
      a.name.localeCompare(b.name),
  );

const flags: Record<string, string[]> = {
  Argentina: ["ar"],
  Australia: ["au"],
  Baltics: ["ee", "lv", "lt"],
  Belgium: ["be"],
  Brazil: ["br"],
  Canada: ["ca"],
  Chile: ["cl"],
  Croatia: ["hr"],
  "Czechia/Slovakia": ["cz", "sk"],
  France: ["fr"],
  Germany: ["de"],
  Global: ["un"],
  Greece: ["gr"],
  "Hong Kong": ["hk"],
  Hungary: ["hu"],
  Iceland: ["is"],
  Israel: ["il"],
  Italy: ["it"],
  Japan: ["jp"],
  Korea: ["kr"],
  Lebanon: ["lb"],
  Mexico: ["mx"],
  Netherlands: ["nl"],
  "New Zealand": ["nz"],
  Nordics: ["dk", "fi", "no", "se"],
  Peru: ["pe"],
  Philippines: ["ph"],
  Poland: ["pl"],
  Portugal: ["pt"],
  Romania: ["ro"],
  Spain: ["es"],
  Sweden: ["se"],
  Switzerland: ["ch"],
  Taiwan: ["tw"],
  "United Kingdom": ["gb"],
  "United States of America": ["us"],
};

const countries = [...new Set(editions.map((edition) => edition.country))].map((name) => ({
  name,
  editionCount: editions.filter((edition) => edition.country === name).length,
}));

const scroller = useTemplateRef("scroller");
const editionRow = useTemplateRef("editionRow");
const smoothScroll = useSmoothScroll();
const activeRow = ref<"countries" | "editions" | "play">("editions");
const { activeEditionIndex: activeIndex } = storeToRefs(store);
const activeCountryIndex = computed(() =>
  countries.findIndex((country) => country.name === editions[activeIndex.value]!.country),
);

const action = computed(() => {
  if (activeRow.value === "countries") {
    return null;
  }

  if (activeRow.value === "play") {
    return "Next";
  }

  return store.selectedEditions.includes(editions[activeIndex.value]!.sku) ? "Deselect" : "Select";
});

onMounted(() => {
  editionRow.value?.children[activeIndex.value]?.scrollIntoView({
    block: "nearest",
    inline: "center",
  });
});

useGamepad((button) => {
  if (button === gamepadButtons.up) {
    activeRow.value = activeRow.value === "play" ? "countries" : "editions";
  } else if (button === gamepadButtons.down) {
    activeRow.value =
      activeRow.value === "editions" || store.selectedCards.length === 0 ? "countries" : "play";
  } else if (button === gamepadButtons.left || button === gamepadButtons.right) {
    const direction = button === gamepadButtons.left ? -1 : 1;

    if (activeRow.value === "countries") {
      moveToCountry(activeCountryIndex.value + direction);
    } else if (activeRow.value === "editions") {
      moveToEdition(activeIndex.value + direction);
    }
  } else if (button === gamepadButtons.a) {
    if (activeRow.value === "editions") {
      selectEdition(activeIndex.value);
    } else if (activeRow.value === "play") {
      router.push("/years");
    }
  } else if (button === gamepadButtons.x) {
    store.selectedEditions = [];

    // The Next button disappears without a selection
    if (activeRow.value === "play") {
      activeRow.value = "countries";
    }
  }
});

function moveToCountry(index: number) {
  const country = countries[index];

  if (country === undefined) {
    return;
  }

  activeRow.value = "countries";
  moveToEdition(editions.findIndex((edition) => edition.country === country.name));
}

function moveToEdition(index: number) {
  if (editions[index] === undefined) {
    return;
  }

  activeIndex.value = index;
  scrollTo(editionRow.value?.children[index]);
}

function scrollTo(element: Element | undefined) {
  const container = scroller.value;

  if (!container || !element) {
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const center =
    elementRect.left + elementRect.width / 2 - containerRect.left - containerRect.width / 2;
  const target = Math.min(
    Math.max(container.scrollLeft + center, 0),
    container.scrollWidth - container.clientWidth,
  );

  smoothScroll(container, "scrollLeft", target);
}

function selectEdition(index: number) {
  const edition = editions[index];

  if (edition === undefined) {
    return;
  }

  activeRow.value = "editions";
  activeIndex.value = index;
  store.toggleEdition(edition.sku);
}
</script>
