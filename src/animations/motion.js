export function configureMotion(enabled) {
  const lowPower =
    navigator.connection?.saveData ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  document.body.classList.toggle("no-rays", !enabled || Boolean(lowPower));
}
export function observeMenu(onActive) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) entry.target.classList.add("revealed");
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
  window.addEventListener("scroll", update, { passive: true });
  update();
  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", update);
  };
}
