/** Whether the little card fits under something that ends at `bottom`, clear of the tabs. `h`: how tall it may be. */
export function roomUnder(bottom, h = 78) {
  const tabs = document.querySelector(".app-tabs")?.getBoundingClientRect();
  const floor = tabs && tabs.height && tabs.top > window.innerHeight / 2 ? tabs.top : window.innerHeight - 12;
  return bottom + 8 + h <= floor - 6;
}
