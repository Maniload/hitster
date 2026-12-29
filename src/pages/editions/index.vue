<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 flex-col">
      <!-- As tall as the country bar and its gap, so the editions are centered -->
      <div class="grow basis-15" />
      <div ref="scroller" class="flex overflow-x-auto px-[50%] py-2 [scrollbar-width:none]">
        <div class="flex shrink-0 flex-col gap-4">
          <div ref="editionRow" class="flex h-80 gap-4">
            <button
              v-for="(edition, index) of editions"
              :key="edition.sku"
              :data-active="activeRow === 'editions' && activeIndex === index ? '' : undefined"
              :data-selected="store.selectedEditions.includes(edition.sku) ? '' : undefined"
              :class="[
                'group relative flex aspect-3/4 w-60 shrink-0 cursor-pointer flex-col items-center text-xl text-mauve-50',
                'outline-pink-400 data-active:outline-8 data-selected:bg-pink-700',
              ]"
              @click="selectEdition(index)"
            >
              <img
                :src="edition.box"
                alt=""
                loading="lazy"
                class="mt-4 mb-2 h-44 w-52 translate-y-1/2 object-contain transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-data-active:translate-y-0 group-data-selected:translate-y-0"
              />
              <div class="relative flex w-full flex-1 flex-col items-center gap-2 bg-black p-4">
                <span class="mb-auto">{{ edition.name }}</span>
                <span class="flex gap-2 text-base">
                  <span
                    v-if="edition.verifiedCount > 0"
                    class="flex items-center gap-1 text-pink-400"
                  >
                    <FontAwesomeIcon :icon="faCircleCheck" />
                    {{ edition.verifiedCount }}
                  </span>
                  <span
                    v-if="edition.verifiedCount < edition.totalCount"
                    class="flex items-center gap-1 opacity-60"
                  >
                    <FontAwesomeIcon :icon="faMusic" />
                    {{
                      edition.playableCount === edition.totalCount
                        ? edition.totalCount
                        : `${edition.playableCount} / ${edition.totalCount}`
                    }}</span
                  >
                </span>
              </div>
              <FontAwesomeIcon
                v-if="settings.favoriteEditions.includes(edition.sku)"
                :icon="faStar"
                class="absolute top-2 right-2 text-2xl text-pink-400"
              />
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
              @click="
                activeRow = 'countries';
                moveToCountry(index);
              "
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
    <ControlsBar
      :action="action"
      back
      :reset="store.selectedEditions.length > 0"
      :filter="store.editionFilter"
      :favorite="favoriteAction"
    />
  </div>
</template>

<script setup lang="ts">
import ControlsBar from "@/components/ControlsBar.vue";
import genericBox from "@/assets/boxes/generic.webp";
import database from "@/gameset_database.json";
import { gamepadButtons, useGamepad } from "@/composables/useGamepad.ts";
import { useSmoothScroll } from "@/composables/useSmoothScroll.ts";
import { playSound } from "@/sounds.ts";
import { useGameStore } from "@/stores/gameStore.ts";
import { useSettingsStore } from "@/stores/settingsStore.ts";
import { faCircleCheck, faMusic, faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { storeToRefs } from "pinia";
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { useRouter } from "vue-router";
import "flag-icons/css/flag-icons.min.css";

const store = useGameStore();
const settings = useSettingsStore();
const router = useRouter();

// Shown first, last entry leads
const pinnedCountries = ["Germany", "Global"];

const boxes = import.meta.glob<string>("@/assets/boxes/*.webp", {
  eager: true,
  import: "default",
});

const allEditions = database.gamesets
  // Same songs as aaae0009
  .filter((gameset) => gameset.sku !== "aaae0014")
  .map((gameset) => ({
    sku: gameset.sku,
    box: boxes[`/src/assets/boxes/${gameset.sku}.webp`] ?? genericBox,
    name: gameset.gameset_data.gameset_name,
    country: gameset.gameset_data.gameset_language.trim(),
    playableCount: gameset.gameset_data.cards.filter((card) => store.cardsById.has(card.Spotify))
      .length,
    verifiedCount: gameset.gameset_data.cards.filter(
      (card) => store.cardsById.get(card.Spotify)?.verified,
    ).length,
    totalCount: gameset.gameset_data.cards.length,
  }))
  .sort(
    (a, b) =>
      pinnedCountries.indexOf(b.country) - pinnedCountries.indexOf(a.country) ||
      a.country.localeCompare(b.country) ||
      a.name.localeCompare(b.name),
  );

const filters = ["All", "Playable", "Favorites"] as const;

// Only updated with the filter, so an accidentally unfavorited edition stays visible
const shownFavorites = ref(settings.favoriteEditions);

const editions = computed(() =>
  allEditions.filter((edition) => {
    if (store.editionFilter === "Playable") {
      return edition.playableCount >= 10;
    }

    return store.editionFilter === "All" || shownFavorites.value.includes(edition.sku);
  }),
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

const countries = computed(() =>
  [...new Set(editions.value.map((edition) => edition.country))].map((name) => ({
    name,
    editionCount: editions.value.filter((edition) => edition.country === name).length,
  })),
);

const scroller = useTemplateRef("scroller");
const editionRow = useTemplateRef("editionRow");
const smoothScroll = useSmoothScroll();
const activeRow = ref<"countries" | "editions" | "play">("editions");
const { activeEditionIndex: activeIndex } = storeToRefs(store);
const activeEdition = computed(() => editions.value[activeIndex.value]);
const activeCountryIndex = computed(() =>
  countries.value.findIndex((country) => country.name === activeEdition.value?.country),
);

const action = computed(() => {
  if (activeRow.value === "countries") {
    return null;
  }

  if (activeRow.value === "play") {
    return "Next";
  }

  if (activeEdition.value === undefined) {
    return null;
  }

  return store.selectedEditions.includes(activeEdition.value.sku) ? "Deselect" : "Select";
});

const favoriteAction = computed(() => {
  if (activeRow.value !== "editions" || activeEdition.value === undefined) {
    return null;
  }

  return settings.favoriteEditions.includes(activeEdition.value.sku) ? "Unfavorite" : "Favorite";
});

watch(activeRow, () => playSound("cursor"));

// Unfavorited editions are gone when coming back to this page
activeIndex.value = Math.max(Math.min(activeIndex.value, editions.value.length - 1), 0);

onMounted(showActiveEdition);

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
  } else if (button === gamepadButtons.l || button === gamepadButtons.r) {
    moveToCountry(activeCountryIndex.value + (button === gamepadButtons.l ? -1 : 1));
  } else if (button === gamepadButtons.a) {
    if (activeRow.value === "editions") {
      selectEdition(activeIndex.value);
    } else if (activeRow.value === "play") {
      playSound("fixed");
      router.push("/years");
    }
  } else if (button === gamepadButtons.x) {
    toggleFavorite();
  } else if (button === gamepadButtons.y) {
    changeFilter();
  } else if (button === gamepadButtons.minus) {
    store.selectedEditions = [];

    // The Next button disappears without a selection
    if (activeRow.value === "play") {
      activeRow.value = "countries";
    }
  } else if (button === gamepadButtons.b) {
    playSound("cancel");
    store.selectedEditions = [];
    activeIndex.value = 0;
    router.push(store.isMultiplayer ? "/multiplayer" : "/");
  }
});

function showActiveEdition() {
  const element = editionRow.value?.children[activeIndex.value];

  element?.scrollIntoView({ block: "nearest", inline: "center" });
  // Replaces a smooth scroll that is still running
  scrollTo(element);
}

async function changeFilter() {
  const sku = activeEdition.value?.sku;

  store.editionFilter = filters[(filters.indexOf(store.editionFilter) + 1) % filters.length]!;
  shownFavorites.value = settings.favoriteEditions;
  playSound("scrollbar");

  // Stays on the same edition if it is still shown
  activeIndex.value = Math.max(
    editions.value.findIndex((edition) => edition.sku === sku),
    0,
  );
  await nextTick();
  showActiveEdition();
}

function toggleFavorite() {
  const sku = activeEdition.value?.sku;

  if (activeRow.value !== "editions" || sku === undefined) {
    return;
  }

  const isFavorite = settings.favoriteEditions.includes(sku);

  settings.favoriteEditions = isFavorite
    ? settings.favoriteEditions.filter((favorite) => favorite !== sku)
    : [...settings.favoriteEditions, sku];
  playSound(isFavorite ? "checkOff" : "checkOn");
}

function moveToCountry(index: number) {
  const country = countries.value[index];

  if (country === undefined) {
    return;
  }

  moveToEdition(editions.value.findIndex((edition) => edition.country === country.name));
}

function moveToEdition(index: number) {
  if (editions.value[index] === undefined) {
    return;
  }

  activeIndex.value = index;
  playSound("cursor");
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
  const edition = editions.value[index];

  if (edition === undefined) {
    return;
  }

  activeRow.value = "editions";
  activeIndex.value = index;
  store.toggleEdition(edition.sku);
  playSound(store.selectedEditions.includes(edition.sku) ? "checkOn" : "checkOff");
}
</script>
