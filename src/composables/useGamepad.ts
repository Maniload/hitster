import { onMounted, onUnmounted } from "vue";

export const gamepadButtons = {
  a: 0,
  b: 1,
  x: 2,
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
  Delete: gamepadButtons.x,
  ArrowUp: gamepadButtons.up,
  ArrowDown: gamepadButtons.down,
  ArrowLeft: gamepadButtons.left,
  ArrowRight: gamepadButtons.right,
};

export function useGamepad(onPress: (button: number) => void) {
  const nextPressTimes = new Map<string, number>();
  let animationFrame: number;
  let lastKeyPressTime = 0;

  function poll(now: number) {
    for (const gamepad of navigator.getGamepads()) {
      gamepad?.buttons.forEach((button, index) => {
        const key = `${gamepad.index}-${index}`;

        if (!button.pressed) {
          nextPressTimes.delete(key);
          return;
        }

        const nextPressTime = nextPressTimes.get(key);

        if (nextPressTime === undefined) {
          onPress(index);
          nextPressTimes.set(key, repeatableButtons.includes(index) ? now + 400 : Infinity);
        } else if (now >= nextPressTime) {
          onPress(index);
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
      onPress(button);
      lastKeyPressTime = event.timeStamp;
    } else if (
      repeatableButtons.includes(button) &&
      event.timeStamp - lastKeyPressTime >= repeatInterval
    ) {
      onPress(button);
      lastKeyPressTime = event.timeStamp;
    }
  }

  onMounted(() => {
    // Buttons still held from the previous page only count once pressed again
    for (const gamepad of navigator.getGamepads()) {
      gamepad?.buttons.forEach((button, index) => {
        if (button.pressed) {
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
