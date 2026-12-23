const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Changes a button's text: the button morphs to its new width instead of jumping, and the new label
// comes into focus. `label` is the element inside the button that holds the text.
export const swapLabel = (button: HTMLElement, label: HTMLElement, text: string) => {
  const from = button.offsetWidth;
  label.textContent = text;
  const to = button.offsetWidth;
  if (reduceMotion.matches) return;
  label.animate(
    [
      { opacity: 0, filter: "blur(4px)", scale: 0.8 },
      { opacity: 1, filter: "blur(0)", scale: 1 },
    ],
    { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  if (from === to) return;
  // Clipped only while it moves: a touch hit area (::after) may reach outside the button.
  button.style.overflow = "hidden";
  const easing = getComputedStyle(document.documentElement).getPropertyValue("--ease-spring");
  button.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 450, easing }).onfinish = () =>
    button.style.removeProperty("overflow");
};
