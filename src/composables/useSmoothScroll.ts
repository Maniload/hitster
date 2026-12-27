export function useSmoothScroll() {
  let animationFrame = 0;

  return (container: Element, property: "scrollLeft" | "scrollTop", target: number) => {
    let position = container[property];
    let lastTime = performance.now();

    cancelAnimationFrame(animationFrame);

    function step(now: number) {
      position += (target - position) * (1 - Math.exp((lastTime - now) / 60));
      lastTime = now;

      if (Math.abs(target - position) < 1) {
        container[property] = target;
        return;
      }

      container[property] = position;
      animationFrame = requestAnimationFrame(step);
    }

    animationFrame = requestAnimationFrame(step);
  };
}
