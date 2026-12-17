/* Tiny imperative toast used by the vanilla maze engine and React views. */
export function toast(message: string) {
  if (typeof document === "undefined") return;
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = message;
  document.body.appendChild(t);
  window.setTimeout(() => t.remove(), 2800);
}
