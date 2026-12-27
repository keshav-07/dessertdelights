export type Child = Node | string | false | 0 | null | undefined;
/** Builds page elements. Words always go in as text, never as HTML, so nothing a customer types can run. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...inside: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) if (value !== undefined) { if (key.startsWith('on')) e.addEventListener(key.slice(2), value as EventListener); else if (key in e && key !== 'role') (e as unknown as Record<string, unknown>)[key] = value; else e.setAttribute(key, String(value)); }
  e.append(...inside.filter((x): x is Node | string => Boolean(x)));
  return e;
}
