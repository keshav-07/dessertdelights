import { drawCake, describeCake, type CakeDesign } from './cake.ts';

/** Redraws a cake stage in the browser, then shrinks lettering that is wider than its cake. */
export function paint(stage: Element, design: CakeDesign) {
  stage.querySelector('[data-cake]')!.innerHTML = drawCake(design);
  stage.toggleAttribute('data-idle', design.name === 'आपका नाम'); // the placeholder uses the small title font
  stage.setAttribute('aria-label', describeCake(design, document.documentElement.lang === 'hi' ? 'hi' : 'en'));
  const text = stage.querySelector<SVGTextElement>('[data-fit]');
  if (!text) return;
  const room = Number(text.dataset.fit), width = text.getComputedTextLength();
  if (width > room) text.setAttribute('font-size', String((parseFloat(text.getAttribute('font-size')!) * room) / width));
}
