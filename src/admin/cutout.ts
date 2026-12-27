/** Puts a cake on the website's soft pink background. Everything happens on the phone: the photo goes nowhere.
 *  The model is U-2-Net (small), free under the Apache 2.0 licence. It loads only when the button is tapped. */
import * as ort from 'onnxruntime-web/wasm';
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';

const side = 320, out = 820;
let ready: Promise<ort.InferenceSession> | null = null;
const load = () => (ready ??= (async () => { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { wasm, mjs }; return ort.InferenceSession.create('/admin/cake-cutter.onnx'); })().catch((e) => { ready = null; throw e; }));
const sheet = (w: number, h: number) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return { c, g: c.getContext('2d', { willReadFrequently: true })! }; };

/** Returns null when no clear cake was found. */
export async function cutOut(file: Blob): Promise<HTMLCanvasElement | null> {
  const session = await load(), pic = await createImageBitmap(file), small = sheet(side, side), n = side * side;
  small.g.drawImage(pic, 0, 0, side, side);
  const px = small.g.getImageData(0, 0, side, side).data, x = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], dev = [0.229, 0.224, 0.225];
  let top = 1; for (let i = 0; i < px.length; i++) if (i % 4 < 3) top = Math.max(top, px[i]!);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c]! / top - mean[c]!) / dev[c]!;
  const got = (await session.run({ [session.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, side, side]) }))[session.outputNames[0]!]!.data as Float32Array;
  let low = 1, high = 0; for (const v of got) { low = Math.min(low, v); high = Math.max(high, v); }
  if (high - low < 0.2) { pic.close(); return null; }
  const mask = small.g.createImageData(side, side); let l = side, r = 0, t = side, b = 0, solid = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.min(1, ((got[i]! - low) / (high - low)) * 1.6 - 0.25)); mask.data[i * 4 + 3] = a * 255;
    if (a > 0.5) { const cx = i % side, cy = Math.floor(i / side); solid++; l = Math.min(l, cx); r = Math.max(r, cx + 1); t = Math.min(t, cy); b = Math.max(b, cy + 1); }
  }
  if (solid < n * 0.04) { pic.close(); return null; }
  small.g.putImageData(mask, 0, 0);
  // Cut the cake out at full size, cropped to what was found.
  l = Math.max(0, l - 4); t = Math.max(0, t - 4); r = Math.min(side, r + 4); b = Math.min(side, b + 4);
  const fx = pic.width / side, fy = pic.height / side, w = (r - l) * fx, h = (b - t) * fy, k = (out * 0.86) / Math.max(w, h), cake = sheet(Math.round(w * k), Math.round(h * k));
  cake.g.imageSmoothingQuality = 'high'; cake.g.drawImage(small.c, l, t, r - l, b - t, 0, 0, cake.c.width, cake.c.height); cake.g.globalCompositeOperation = 'source-in'; cake.g.drawImage(pic, l * fx, t * fy, w, h, 0, 0, cake.c.width, cake.c.height); pic.close();
  const done = sheet(out, out), shade = done.g.createLinearGradient(0, 0, 140, out); shade.addColorStop(0, '#fff6ea'); shade.addColorStop(1, '#fbccd0');
  done.g.fillStyle = shade; done.g.fillRect(0, 0, out, out); done.g.shadowColor = 'rgb(96 9 25 / .35)'; done.g.shadowBlur = 34; done.g.shadowOffsetY = 18;
  done.g.drawImage(cake.c, (out - cake.c.width) / 2, (out - cake.c.height) / 2); return done.c;
}
