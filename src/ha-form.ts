/** Home Assistant loads <ha-form> on demand; the editors of built-in cards pull it in. False if it is still missing after 5 s. */
export async function ensureHaForm(): Promise<boolean> {
  if (customElements.get("ha-form")) return true;
  try {
    await (customElements.get("hui-tile-card") as any)?.getConfigElement?.();
  } catch {
    // next attempt
  }
  if (!customElements.get("ha-form")) {
    try {
      const helpers = await (window as any).loadCardHelpers?.();
      const card = await helpers?.createCardElement({ type: "tile", entity: "sun.sun" });
      await (card?.constructor as any)?.getConfigElement?.();
    } catch {
      // wait below
    }
  }
  return Promise.race([
    customElements.whenDefined("ha-form").then(() => true),
    new Promise<boolean>((r) => window.setTimeout(() => r(false), 5000)),
  ]);
}
