import feltUrl from '../assets/desk-felt.webp';
import paperUrl from '../assets/desk-paper.webp';

export type DeskSurface = 'felt' | 'paper';
export type DeskSurfaces = { felt: TexImageSource; paper: TexImageSource };

// The grain is a quiet surface, not a hero texture. Fewer strands keep the
// worker below the opening's frame budget without flattening the felt.
export const SURFACE_STROKES: Record<DeskSurface, number> = { felt: 84000, paper: 20000 };

const textureSize = () => (typeof window !== 'undefined' && window.innerWidth <= 767
  ? { width: 768, height: 576 }
  : { width: 1024, height: 768 });

type PaintContext = Pick<CanvasRenderingContext2D,
  'fillStyle' | 'strokeStyle' | 'lineWidth' | 'fillRect' | 'createRadialGradient' |
  'beginPath' | 'moveTo' | 'quadraticCurveTo' | 'stroke'>;

// Pure painter so the same grain can run in a worker, on a fallback canvas,
// or against a stub context in tests. `detail` scales the strand count.
export function paintDeskSurface(
  ctx: PaintContext, surface: DeskSurface,
  width = 1024, height = 768, detail = 1,
) {
  let seed = 2397;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const wool = surface === 'felt';
  const scale = width / 1024;
  ctx.fillStyle = wool ? '#484d47' : '#e8d8b9';
  ctx.fillRect(0, 0, width, height);
  // Soft clumps beneath individual strands break up the uniform digital grain.
  for (let i = 0; i < 560; i++) {
    const x = random()*width, y = random()*height, r = (9 + 67*random())*scale;
    const cloud = ctx.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0, random()>.5 ? '#efe4c40a' : '#37372c08');
    cloud.addColorStop(1,'transparent');
    ctx.fillStyle = cloud; ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  const strands = Math.round(SURFACE_STROKES[surface] * detail);
  for (let i = 0; i < strands; i++) {
    const x = random()*width, y = random()*height;
    const angle = random()*Math.PI + .48*Math.sin(x/70+y/180);
    const length = ((wool ? 1.8 : 2.4) + random()*(wool ? 5 : 9))*scale;
    const dx = length*Math.cos(angle), dy = length*Math.sin(angle);
    ctx.strokeStyle = random()>.48 ? (wool ? '#dce1d025' : '#fff7d524') : (wool ? '#141b182f' : '#7964471b');
    ctx.lineWidth = (.42 + random()*.72)*scale;
    ctx.beginPath(); ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+dx*.5-dy*.17,y+dy*.5+dx*.17,x+dx,y+dy); ctx.stroke();
  }
}

let cached: Promise<DeskSurfaces> | null = null;

// Generating ~143k strands on the main thread froze the opening for a second.
// The worker keeps that work off the frame budget; older browsers get a
// lighter texture painted in two yielding passes instead.
export function loadDeskSurfaces(): Promise<DeskSurfaces> {
  if (!cached) {
    const size = textureSize();
    const decode = async (url: string) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    };
    // These small WebPs are rendered by paintDeskSurface. Decode off the
    // opening's critical CPU path; retain the painter for a missing asset.
    cached = Promise.all([decode(feltUrl), decode(paperUrl)])
      .then(([felt, paper]) => ({ felt, paper }))
      .catch(() => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
        ? workerSurfaces(size).catch(() => fallbackSurfaces(size))
        : fallbackSurfaces(size))
      .catch(error => { cached = null; throw error; });
  }
  return cached;
}

function workerSurfaces(size: { width: number; height: number }) {
  return new Promise<DeskSurfaces>((resolve, reject) => {
    const worker = new Worker(new URL('./desk-texture.worker.ts', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => { worker.terminate(); reject(new Error('desk texture worker timed out')); }, 10000);
    worker.onmessage = ({ data }: MessageEvent<DeskSurfaces>) => {
      clearTimeout(timer); worker.terminate(); resolve(data);
    };
    worker.onerror = () => { clearTimeout(timer); worker.terminate(); reject(new Error('desk texture worker failed')); };
    worker.postMessage(size);
  });
}

async function fallbackSurfaces(size: { width: number; height: number }): Promise<DeskSurfaces> {
  const paint = (surface: DeskSurface) => {
    const canvas = document.createElement('canvas');
    canvas.width = size.width; canvas.height = size.height;
    paintDeskSurface(canvas.getContext('2d')!, surface, size.width, size.height, .12);
    return canvas;
  };
  const felt = paint('felt');
  await new Promise(resolve => setTimeout(resolve, 0));
  return { felt, paper: paint('paper') };
}