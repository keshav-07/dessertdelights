/** Makes any phone photo upright and light, about 90 KB, before it is sent. It tries a good quality first and goes lower only for busy photos. */
const lightEnough = 90_000;
export async function shrink(file: ImageBitmapSource): Promise<Blob> {
  const bad = () => new Error(document.documentElement.lang.startsWith('hi') ? 'यह फ़ोटो नहीं खुली। दूसरी चुनें।' : 'This photo could not be opened. Try another one.');
  const pic = await createImageBitmap(file).catch(() => { throw bad(); });
  let best: Blob | null = null;
  for (const [side, quality] of [[900, 0.8], [900, 0.65], [760, 0.65], [760, 0.5]] as const) {
    const k = Math.min(1, side / Math.max(pic.width, pic.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(pic.width * k)), height: Math.max(1, Math.round(pic.height * k)) }), g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff6ea'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height);
    const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, quality));
    // iPhones cannot make WebP and hand back a large PNG instead, so they use JPEG.
    let made = await as('image/webp'); if (made?.type !== 'image/webp') made = await as('image/jpeg');
    if (made && (!best || made.size < best.size)) best = made;
    if (best && best.size <= lightEnough) break;
  }
  pic.close();
  if (!best) throw bad();
  return best;
}
