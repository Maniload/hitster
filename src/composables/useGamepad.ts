import { useSettingsStore } from "@/stores/settingsStore.ts";
import { onMounted, onUnmounted } from "vue";

export const gamepadButtons = {
  a: 1,
  b: 0,
  x: 3,
  y: 2,
  l: 4,
  r: 5,
  minus: 8,
  plus: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};

const repeatableButtons = [
  gamepadButtons.up,
  gamepadButtons.down,
  gamepadButtons.left,
  gamepadButtons.right,
];

const repeatInterval = 50;

const keyMappings: Record<string, number> = {
  Enter: gamepadButtons.a,
  Backspace: gamepadButtons.b,
  x: gamepadButtons.x,
  y: gamepadButtons.y,
  l: gamepadButtons.l,
  r: gamepadButtons.r,
  Delete: gamepadButtons.minus,
  Escape: gamepadButtons.plus,
  ArrowUp: gamepadButtons.up,
  ArrowDown: gamepadButtons.down,
  ArrowLeft: gamepadButtons.left,
  ArrowRight: gamepadButtons.right,
};

function getStickDirection([x = 0, y = 0]: readonly number[]) {
  if (Math.max(Math.abs(x), Math.abs(y)) < 0.5) {
    return null;
  }

  if (Math.abs(x) > Math.abs(y)) {
    return x < 0 ? gamepadButtons.left : gamepadButtons.right;
  }

  return y < 0 ? gamepadButtons.up : gamepadButtons.down;
}

function getPressedButtons(gamepad: Gamepad) {
  const stickDirection = getStickDirection(gamepad.axes);

  return gamepad.buttons.map((button, index) => button.pressed || index === stickDirection);
}

// The gamepad index is null for the keyboard
export function useGamepad(onPress: (button: number, gamepadIndex: number | null) => void) {
  const settings = useSettingsStore();
  const nextPressTimes = new Map<string, number>();
  let animationFrame: number;
  let lastKeyPressTime = 0;

  function onGamepadPress(button: number, gamepadIndex: number) {
    // Cross confirms and circle goes back, the other way around than on Nintendo controllers
    if (settings.controller === "playstation" && button === gamepadButtons.a) {
      onPress(gamepadButtons.b, gamepadIndex);
    } else if (settings.controller === "playstation" && button === gamepadButtons.b) {
      onPress(gamepadButtons.a, gamepadIndex);
    } else {
      onPress(button, gamepadIndex);
    }
  }

  function poll(now: number) {
    for (const gamepad of navigator.getGamepads()) {
      if (!gamepad) {
        continue;
      }

      getPressedButtons(gamepad).forEach((pressed, index) => {
        const key = `${gamepad.index}-${index}`;

        if (!pressed) {
          nextPressTimes.delete(key);
          return;
        }

        const nextPressTime = nextPressTimes.get(key);

        if (nextPressTime === undefined) {
          onGamepadPress(index, gamepad.index);
          nextPressTimes.set(key, repeatableButtons.includes(index) ? now + 400 : Infinity);
        } else if (now >= nextPressTime) {
          onGamepadPress(index, gamepad.index);
          nextPressTimes.set(key, now + repeatInterval);
        }
      });
    }

    animationFrame = requestAnimationFrame(poll);
  }

  function onKeyDown(event: KeyboardEvent) {
    const button = keyMappings[event.key];

    if (button === undefined) {
      return;
    }

    event.preventDefault();

    if (!event.repeat) {
      onPress(button, null);
      lastKeyPressTime = event.timeStamp;
    } else if (
      repeatableButtons.includes(button) &&
      event.timeStamp - lastKeyPressTime >= repeatInterval
    ) {
      onPress(button, null);
      lastKeyPressTime = event.timeStamp;
    }
  }

  onMounted(() => {
    // Buttons still held from the previous page only count once pressed again
    for (const gamepad of navigator.getGamepads()) {
      if (!gamepad) {
        continue;
      }

      getPressedButtons(gamepad).forEach((pressed, index) => {
        if (pressed) {
          nextPressTimes.set(`${gamepad.index}-${index}`, Infinity);
        }
      });
    }

    window.addEventListener("keydown", onKeyDown);
    animationFrame = requestAnimationFrame(poll);
  });

  onUnmounted(() => {
    window.removeEventListener("keydown", onKeyDown);
    cancelAnimationFrame(animationFrame);
  });
}
