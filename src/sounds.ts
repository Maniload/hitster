import cancel from "@/assets/sounds/se_system_cancel.wav";
import checkOff from "@/assets/sounds/se_system_check_off.wav";
import checkOn from "@/assets/sounds/se_system_check_on.wav";
import cursor from "@/assets/sounds/se_system_cursor.wav";
import fixed from "@/assets/sounds/se_system_fixed.wav";
import scrollbar from "@/assets/sounds/se_system_scrollbar.wav";
import { getGain, useSettingsStore } from "@/stores/settingsStore.ts";

const sounds = {
  cancel: new Audio(cancel),
  checkOff: new Audio(checkOff),
  checkOn: new Audio(checkOn),
  cursor: new Audio(cursor),
  fixed: new Audio(fixed),
  scrollbar: new Audio(scrollbar),
};

export function playSound(name: keyof typeof sounds) {
  sounds[name].volume = getGain(useSettingsStore().soundVolume);
  sounds[name].currentTime = 0;
  sounds[name].play();
}
