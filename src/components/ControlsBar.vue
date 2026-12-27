<template>
  <div class="flex h-11 items-center justify-end gap-1 bg-black px-6">
    <template v-if="reset">
      <img :src="buttonUp" alt="" class="size-8" />
      <span class="mr-4">Reset</span>
    </template>
    <template v-if="back">
      <img :src="buttonDown" alt="" class="size-8" />
      <span class="mr-4">Back</span>
    </template>
    <template v-if="action">
      <img :src="buttonRight" alt="" class="size-8" />
      {{ action }}
    </template>
  </div>
</template>

<script setup lang="ts">
import buttonDown from "@/assets/buttons/Generic_Button_Down.svg";
import buttonRight from "@/assets/buttons/Generic_Button_Right.svg";
import buttonUp from "@/assets/buttons/Generic_Button_Up.svg";

defineProps<{ action: string | null; back?: boolean; reset?: boolean }>();
</script>
