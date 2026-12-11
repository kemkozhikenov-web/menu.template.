export function configureMotion(enabled) {
  const lowPower =
    navigator.connection?.saveData ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  document.body.classList.toggle("no-rays", !enabled || Boolean(lowPower));
}
export function observeMenu(onActive) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.03 },
  );
  document.querySelectorAll(".dish").forEach((card) => observer.observe(card));
  const sections = [...document.querySelectorAll(".menu-section")];
  const update = () => {
    const boundary =
      (document.querySelector(".menu-tools")?.getBoundingClientRect().bottom ??
        0) + 55;
    const active =
      sections
        .filter((section) => section.getBoundingClientRect().top <= boundary)
        .at(-1) ?? sections[0];
    if (active) onActive(active.dataset.category);
  };
  let pendingFrame = 0;
  const scheduleUpdate = () => {
    if (pendingFrame) return;
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0;
      update();
    });
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  update();
  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", scheduleUpdate);
    cancelAnimationFrame(pendingFrame);
  };
}
