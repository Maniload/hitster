<template>
  <div class="flex h-11 items-center justify-end gap-5 bg-black px-6">
    <span v-if="menu" class="flex items-center gap-2">
      <img :src="glyphs.menu" alt="" class="size-5" />
      Menu
    </span>
    <span v-if="next" class="flex items-center gap-2">
      <img :src="glyphs.next" alt="" class="size-5" />
      Next
    </span>
    <span v-if="remove" class="flex items-center gap-2">
      <img :src="glyphs.remove" alt="" class="size-5" />
      Remove Player
    </span>
    <span v-if="addPlayer" class="flex items-center gap-2">
      <img :src="glyphs.addPlayer" alt="" class="size-5" />
      Add Player
    </span>
    <span v-if="reset" class="flex items-center gap-2">
      <img :src="glyphs.reset" alt="" class="size-5" />
      Reset
    </span>
    <span v-if="filter" class="flex items-center gap-2">
      <img :src="glyphs.filter" alt="" class="size-5" />
      Filter: {{ filter }}
    </span>
    <span v-if="favorite" class="flex items-center gap-2">
      <img :src="glyphs.favorite" alt="" class="size-5" />
      {{ favorite }}
    </span>
    <span v-if="back" class="flex items-center gap-2">
      <img :src="glyphs.back" alt="" class="size-5" />
      Back
    </span>
    <span v-if="action" class="flex items-center gap-2">
      <img :src="glyphs.action" alt="" class="size-5" />
      {{ action }}
    </span>
  </div>
</template>

<script setup lang="ts">
import circle from "@/assets/steam-glyphs/light/ps_button_circle.svg";
import create from "@/assets/steam-glyphs/light/ps5_button_create.svg";
import cross from "@/assets/steam-glyphs/light/ps_button_x.svg";
import options from "@/assets/steam-glyphs/light/ps5_button_options.svg";
import r1 from "@/assets/steam-glyphs/light/ps5_r1.svg";
import square from "@/assets/steam-glyphs/light/ps_button_square.svg";
import triangle from "@/assets/steam-glyphs/light/ps_button_triangle.svg";
import buttonA from "@/assets/steam-glyphs/light/shared_button_a.svg";
import buttonB from "@/assets/steam-glyphs/light/shared_button_b.svg";
import buttonR from "@/assets/steam-glyphs/light/switchpro_r.svg";
import buttonX from "@/assets/steam-glyphs/light/shared_button_x.svg";
import buttonY from "@/assets/steam-glyphs/light/shared_button_y.svg";
import east from "@/assets/steam-glyphs/light/shared_buttons_e.svg";
import north from "@/assets/steam-glyphs/light/shared_buttons_n.svg";
import south from "@/assets/steam-glyphs/light/shared_buttons_s.svg";
import west from "@/assets/steam-glyphs/light/shared_buttons_w.svg";
import minus from "@/assets/steam-glyphs/light/switchpro_button_minus.svg";
import plus from "@/assets/steam-glyphs/light/switchpro_button_plus.svg";
import { useSettingsStore } from "@/stores/settingsStore.ts";
import { computed } from "vue";

defineProps<{
  action: string | null;
  back?: boolean;
  reset?: boolean;
  menu?: boolean;
  next?: boolean;
  remove?: boolean;
  addPlayer?: boolean;
  filter?: string;
  favorite?: string | null;
}>();

const settings = useSettingsStore();

const glyphs = computed(() => {
  if (settings.controller === "playstation") {
    return {
      menu: options,
      next: options,
      reset: create,
      remove: create,
      addPlayer: r1,
      ...(settings.directionalButtons
        ? { filter: west, favorite: north, back: east, action: south }
        : { filter: square, favorite: triangle, back: circle, action: cross }),
    };
  }

  return {
    menu: plus,
    next: plus,
    reset: minus,
    remove: minus,
    addPlayer: buttonR,
    ...(settings.directionalButtons
      ? { filter: west, favorite: north, back: south, action: east }
      : { filter: buttonY, favorite: buttonX, back: buttonB, action: buttonA }),
  };
});
</script>
