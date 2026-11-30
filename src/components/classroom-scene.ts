import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import shenlongUrl from '../assets/shenlong-opening.webp';
import courtyardUrl from '../assets/sunset-courtyard.webp';
import grainUrl from '../assets/wood-grain.webp';
import normalUrl from '../assets/wood-normal.webp';
import { paperInk } from './paper-ink';
import { loadDeskSurfaces, type DeskSurfaces } from './classroom-textures';

// Smootherstep: zero velocity and acceleration at both ends, so the camera
// settles without the visible stop of a cubic ease.
const ease = (n: number) => { const t = T.MathUtils.clamp(n, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/**
 * One place for the opening's tuning values. The poster stills, the live
 * camera, the light and the ink must agree; changing a pose or a time here
 * changes every consumer, so a later lighting pass only edits this table.
 */
export const OPENING = {
  /** Camera travel from the window to the settled desk, in milliseconds. */
  travelMs: 2700,
  /** The live camera holds the poster pose for this long before moving. */
  holdMs: 180,
  /** The wash starts this long after the click, with the tip on the paper. */
  contactMs: 780,
  /** The push-in starts after the ink has been visible for a moment. */
  pushMs: 1020,
  pushEndMs: 1780,
  /** The screen turns black here; the reader's route changes just after. */
  blackMs: 1840,
  endMs: 2100,
  /** Ink wash growth, in seconds after contact. */
  inkDelaySeconds: 0,
  camera: {
    landscape: {
      fov: [47, 42] as const,
      positions: [v(-5.25, 1.78, 5.68), v(-3.9, 2.5, 5.75), v(-1.35, 4.65, 3.65), v(0, 5.55, 2.55)] as const,
      targets: [v(-8.1, 1.61, 3.7), v(-4.7, .74, -.8), v(-.75, .18, -.42), v(0, .08, .12)] as const,
    },
    portrait: {
      fov: [55, 51] as const,
      positions: [v(-4.75, 1.83, 5.53), v(-3.7, 2.95, 5.6), v(-.9, 5.35, 3.55), v(0, 6.85, 1.72)] as const,
      targets: [v(-8.3, 1.50, 3.5), v(-4.65, .72, -.9), v(-.45, .16, -.4), v(0, .10, .12)] as const,
    },
  },
  light: {
    sun: '#ffbd7b',
    sunIntensity: 2.5,
    sky: '#e2ebf4',
    ground: '#64534b',
    hemisphere: 0.72,
    environment: 0.26,
    exposure: 1.02,
    fog: '#b1a497',
    fogStart: 0.014,
    fogEnd: 0.008,
    /** The low sun outside the window; the same position in stills and live. */
    position: v(-9, 2.05, 3.7),
  },
  /** The close-up offset from the ink contact, away from the leaning shaft. */
  closeup: v(.012, .077, .024),
} as const;

export type DeskAssets = { images: HTMLImageElement[]; surfaces: DeskSurfaces };

let assetsPromise: Promise<DeskAssets> | null = null;

// Decoded plates and painted surfaces are cached module-wide: the idle preload
// and the scene build share one promise, so opening never waits on them twice.
export function loadDeskAssets(): Promise<DeskAssets> {
  if (!assetsPromise) {
    assetsPromise = Promise.all([
      Promise.all([shenlongUrl, grainUrl, normalUrl, courtyardUrl].map(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      })),
      loadDeskSurfaces(),
    ]).then(([images, surfaces]) => ({ images, surfaces }))
      .catch(error => { assetsPromise = null; throw error; });
  }
  return assetsPromise;
}

export interface ClassroomOptions {
  /** The first real frame (the poster pose) has been drawn. */
  onFirstFrame?: () => void;
  /** The camera has settled over the desk; the question may appear. */
  onSettled?: () => void;
  /** The ink has filled the frame; the route may change. */
  onBlack?: () => void;
  /** The GPU context was lost; `navigating` says whether a strike had begun. */
  onContextLost?: (navigating: boolean) => void;
}

export interface Classroom {
  begin(): void;
  strike(): { x: number; y: number };
  visibility(value: boolean): void;
  dispose(): void;
}

export function createClassroom(
  canvas: HTMLCanvasElement,
  assets: DeskAssets,
  options: ClassroomOptions = {},
): Classroom {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  // The room is static; only the brush moves. Bake the shadow map once and
  // refresh it while the light drifts or the brush is striking.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  // A filmic curve keeps the warm paper highlights from clipping.
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = OPENING.light.exposure;
  const scene = new T.Scene();
  scene.background = new T.Color(OPENING.light.fog);
  scene.fog = new T.FogExp2(OPENING.light.fog, OPENING.light.fogStart);
  const camera = new T.PerspectiveCamera(OPENING.camera.landscape.fov[0], 1, 0.018, 120);
  const [facsimile, grain, normal, courtyard] = assets.images.map(image => {
    const texture = new T.Texture(image);
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  });
  facsimile.colorSpace = grain.colorSpace = courtyard.colorSpace = T.SRGBColorSpace;
  const [wool, fibre] = [assets.surfaces.felt, assets.surfaces.paper].map(source => {
    const texture = new T.Texture(source);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  });
  const textures = [facsimile, grain, normal, courtyard, wool, fibre];
  const pigment = (color: string) => new T.MeshStandardMaterial({ color });
  const oak = new T.MeshStandardMaterial({map:grain, normalMap:normal, normalScale:new T.Vector2(.48,.48), roughness:.62});
  const felt = new T.MeshStandardMaterial({map:wool,bumpMap:wool,bumpScale:.0016,roughness:1});
  const paper = new T.MeshStandardMaterial({map:fibre,bumpMap:fibre,bumpScale:.00065,roughness:.96});
  const frame = pigment('#3b352b'), ivory = pigment('#e2d6ba');
  const bamboo = new T.MeshStandardMaterial({color:'#bc874a',roughness:.46,bumpMap:grain,bumpScale:.0006});
  const ink = new T.MeshPhysicalMaterial({color:'#070808',roughness:.095,clearcoat:1,clearcoatRoughness:.05});
  const studio = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(studio,.04);
  scene.environment = reflections.texture;
  scene.environmentIntensity = OPENING.light.environment;
  studio.dispose(); pmrem.dispose();
  const boxShape = new T.BoxGeometry();
  const softenedEdge = new RoundedBoxGeometry(1, 1, 1, 1, .018);
  // The room is hidden for the final ink close-up: only the desk, sheet,
  // brush and wash remain, so the push-in does not draw the whole classroom.
  const room = new T.Group();
  scene.add(room);
  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material | T.Material[], x: number, y: number, z: number) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(parent: T.Object3D, mat: T.Material | T.Material[], x: number, y: number, z: number, w: number, h: number, d: number) {
    const item = mesh(parent, mat === oak ? softenedEdge : boxShape, mat, x, y, z);
    item.scale.set(w, h, d);
    return item;
  }
  function desk(x: number, z: number, width: number, depth: number, parent: T.Object3D = room) {
    box(parent, oak, x, -.12, z, width, .24, depth);
    // The shallow apron and book shelf are visible during the crossing shot.
    for (const side of [-1, 1]) {
      box(parent, oak, x, -.32, z + side * (depth / 2 - .20), width - .32, .20, .10);
    }
    box(parent, oak, x, -.57, z, width - .42, .075, depth - .40);
    for (const i of [-1, 1]) for (const j of [-1, 1])
      box(parent, frame, x + i * (width / 2 - .22), -1.1, z + j * (depth / 2 - .22), .12, 1.9, .12);
  }
  const floor = pigment('#a19c8d'), grout = pigment('#817d71');
  box(room, floor, 1.0, -2.1, -2, 18, .2, 24);
  for (let x = -8; x <= 10; x += 2) box(room, grout, x, -1.997, -2, .012, .004, 24);
  for (let z = -14; z <= 10; z += 2) box(room, grout, 1, -1.997, z, 18, .004, .012);
  box(room, ivory, 1, 2, -12, 18, 10, .18);
  box(room, frame, 1, -1.88, -11.89, 18, .24, .06);
  box(room, frame, 1, 2, -11.8, 8, 2.9, .14);
  // Framed board, chalk ledge, storage shelves and ceiling strip lights.
  box(room, oak, 1, .54, -11.55, 8.18, .09, .43);
  for (const x of [-3.08, 5.08]) box(room, oak, x, 2, -11.73, .12, 3, .18);
  box(room, oak, 1, 3.48, -11.73, 8.26, .1, .18);
  for (const y of [-1.7, -.9, -.1, .72]) box(room, oak, 7.3, y, -8.2, 2.8, .09, .7);
  for (const x of [5.9,8.7]) box(room, frame, x, -.6, -8.2, .08, 2.8, .7);
  const hanging = document.createElement('canvas');
  hanging.width = 256; hanging.height = 768;
  const lettering = hanging.getContext('2d')!;
  lettering.fillStyle = '#ded1ac'; lettering.fillRect(0,0,256,768);
  lettering.fillStyle = '#292c26'; lettering.textAlign = 'center';
  lettering.font = '138px KaiTi, serif';
  [...'永和九年'].forEach((glyph,i) => lettering.fillText(glyph,128,173+i*145));
  lettering.fillStyle = '#984f36'; lettering.fillRect(174,657,25,30);
  const hangingMap = new T.CanvasTexture(hanging); hangingMap.colorSpace = T.SRGBColorSpace;
  textures.push(hangingMap);
  mesh(room, new T.PlaneGeometry(.93,2.72), new T.MeshStandardMaterial({map:hangingMap}), -4.45, 1.93,-11.7);
  for (const y of [.52,3.33]) box(room, oak,-4.45,y,-11.68,1.1,.09,.1);

  // A distant courtyard seen through the real sash. Keep the sky away from
  // the glazing so the frame moves against the hills as the camera turns.
  const outside = new T.Mesh(new T.PlaneGeometry(46, 16),
    new T.MeshBasicMaterial({ map: courtyard, toneMapped: false, fog: false }));
  outside.rotation.y = Math.PI / 2;
  outside.position.set(-17, 3.24, -2);
  room.add(outside);

  const sunFace = document.createElement('canvas');
  sunFace.width = sunFace.height = 128;
  const face = sunFace.getContext('2d')!;
  const halo = face.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, '#ffeed0');
  halo.addColorStop(.26, '#fff2cd');
  halo.addColorStop(.29, 'rgba(255,224,161,.65)');
  halo.addColorStop(.43, 'rgba(255,197,133,.20)');
  halo.addColorStop(1, 'rgba(255,193,128,0)');
  face.fillStyle = halo; face.fillRect(0, 0, 128, 128);
  const sunMap = new T.CanvasTexture(sunFace);
  sunMap.colorSpace = T.SRGBColorSpace; textures.push(sunMap);
  const sunDisc = new T.Sprite(new T.SpriteMaterial({ map: sunMap, depthWrite: false, fog: false, toneMapped: false }));
  sunDisc.scale.set(1.42, 1.42, 1);
  sunDisc.position.set(-15, 2.36, -.82);
  room.add(sunDisc);

  // A real window wall: piers, a sill course and a warm plaster face give the
  // bright outside something to be seen against.
  const plaster = new T.MeshStandardMaterial({ color: '#c5baab', roughness: .96, bumpMap: fibre, bumpScale: .0009 });
  box(room, plaster, -8.08, -.75, -1.5, .2, 2.7, 21);
  box(room, plaster, -8.08, 5.6, -1.5, .2, 2.2, 21);
  for (let z = -12.5; z <= 9.5; z += 3) {
    box(room, plaster, -8.02, 2.6, z, .2, 4, .14);
    box(room, frame, -7.92, 2.6, z, .09, 4, .1);
  }
  const rebate = new T.MeshStandardMaterial({ color: '#6d5139', roughness: .72, map: grain });
  const brass = new T.MeshStandardMaterial({ color: '#917657', metalness: .48, roughness: .45 });
  const glass = new T.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: .04, depthWrite: false });
  for (let z = -11; z <= 8; z += 3) {
    const pane = box(room, glass, -7.94, 2.6, z, .04, 4, 2.92);
    pane.castShadow = false;
    box(room, frame, -7.88, 2.4, z, .09, .08, 3);
    box(room, oak, -7.86, .5, z, .45, .14, 3);
    for (const side of [-1, 1]) {
      box(room, rebate, -7.865, 2.55, z + side * 1.40, .07, 3.86, .055);
    }
    box(room, rebate, -7.86, .64, z, .09, .09, 2.85);
    box(room, brass, -7.81, 1.67, z + 1.36, .04, .16, .055);
    box(room, brass, -7.77, 1.71, z + 1.30, .07, .028, .16);
  }
  for (const z of [-8,-3]) {
    box(room, ivory, .4, 5.1, z, 3.8, .12, .36).castShadow = false;
    box(room, glass, .4, 5.03, z, 3.7, .03, .31).castShadow = false;
  }
  for (const z of [-8, -4.6]) for (const x of [-5, 0, 5]) {
    desk(x, z, 3.8, 1.65);
    box(room, felt, x, .018, z, 2.9, .035, 1.28);
    box(room, paper, x - .35, .05, z, 1.15, .025, .78);
    box(room, oak, x, -1.05, z + 1.36, 1.15, .16, .82);
    box(room, oak, x, -.52, z + 1.72, 1.15, .93, .12);
    for (const dx of [-.46,.46]) for (const dz of [-.3,.3])
      box(room, frame, x+dx, -1.55, z+1.36+dz, .07, .9, .07);
  }
  // The nearest empty desk gives the window still its foreground corner.
  desk(-6.68, 2.32, 2.15, 1.55);
  box(room, felt, -6.68, .018, 2.32, 1.86, .035, 1.26);
  box(room, paper, -6.49, .05, 2.31, .95, .025, .66);

  const table = new T.Group();
  scene.add(table);
  desk(0, 0, 7.3, 4.5, table);
  box(table, felt, .02, .018, -.02, 6.89, .036, 4.09);
  const sheets = new T.Group();
  scene.add(sheets);
  for (let i = 0; i < 4; i++) {
    box(sheets, paper, -.31 + i * .014, .059 + .01 * i, -.04, 4.26, .012, 2.86);
  }
  // Fine irregularities on the exposed edge of the top sheet catch grazing light.
  const topSheet = new T.PlaneGeometry(4.26,2.86,128,72);
  const edge = topSheet.attributes.position;
  for (let i=0; i<edge.count; i++) {
    const x=edge.getX(i), y=edge.getY(i);
    const ripple=.003*Math.sin(x*79+y*91)+.005*Math.sin(x*38-y*27);
    if (Math.abs(x)>2.12) edge.setX(i,x+ripple);
    if (Math.abs(y)>1.42) edge.setY(i,y+ripple);
    edge.setZ(i,.003*Math.sin(x*5+y*2)+.004*Math.cos(x*2-y*3));
  }
  topSheet.computeVertexNormals();
  const top = mesh(sheets,topSheet,paper,-.263,.101,-.04);
  top.rotation.x=-Math.PI/2;
  const book = new T.Group();
  scene.add(book);
  // Six concertina leaves carry contiguous slices of the same credited plate.
  const board = pigment('#393f39'), pageEdge = pigment('#d9c9a7');
  box(book,board,-.15,.016,0,2.70,.032,1.84);
  const titleStrip = document.createElement('canvas');
  titleStrip.width = 128; titleStrip.height = 512;
  const label = titleStrip.getContext('2d')!;
  label.fillStyle = '#424b44'; label.fillRect(0,0,128,512);
  label.fillStyle = '#e4d6b4'; label.fillRect(38,42,58,241);
  label.fillStyle = '#332e24'; label.textAlign = 'center';
  label.font = '49px "Kaiti SC", STKaiti, KaiTi, serif';
  [...'蘭亭序'].forEach((glyph,i) => label.fillText(glyph,67,106+60*i));
  const coverTexture = new T.CanvasTexture(titleStrip);
  coverTexture.colorSpace = T.SRGBColorSpace; textures.push(coverTexture);
  const cover = mesh(book,new T.PlaneGeometry(.36,1.80),
    new T.MeshStandardMaterial({map:coverTexture,roughness:.94}),-1.32,.061,0);
  cover.rotation.x = -Math.PI/2;
  for (let i=0; i<4; i++) box(book,i%2 ? ivory : pageEdge,0,.04+i*.009,0,2.35,.009,1.80);
  const bookWidth = 2.28, folds = 6;
  const leaf = new T.PlaneGeometry(bookWidth,1.76,folds*8,8);
  const vertices = leaf.attributes.position;
  for (let i=0; i<vertices.count; i++) {
    const u = (vertices.getX(i)/bookWidth+.5)*folds;
    const ridge = 1 - Math.abs(1 - ((u+2)%2));
    vertices.setZ(i,.16*ridge+.007*Math.cos(2*Math.PI*u));
  }
  // Unshared normals keep a definite ridge where two folded leaves meet.
  const creased = leaf.toNonIndexed();
  leaf.dispose();
  creased.computeVertexNormals();
  const plate = mesh(book,creased,new T.MeshStandardMaterial({map:facsimile,roughness:.97,side:T.DoubleSide}),0,.080,0);
  plate.rotation.x = -Math.PI/2;
  const glaze = new T.MeshPhysicalMaterial({color:'#393832',roughness:.27,clearcoat:.82,clearcoatRoughness:.19});
  const bowl = new T.LatheGeometry([[0,0],[.43,0],[.53,.07],[.61,.2],[.61,.235],[.55,.25],[.51,.19],[.44,.09],[0,.08]].map(([x,y])=>new T.Vector2(x,y)), 64);
  const dish = new T.Group();
  scene.add(dish);
  mesh(dish, bowl, glaze, 0, .052, 0);
  mesh(dish, new T.CylinderGeometry(.52, .46, .045, 64), ink, 0, .20, 0);

  // The group's origin is the wet tip, shared with the ink's contact point.
  const brush = new T.Group();
  scene.add(brush);
  const hairs = new T.LatheGeometry([[0,0],[.028,.07],[.055,.18],[.067,.28],[.055,.36]].map(([x,y])=>new T.Vector2(x,y)), 32);
  const bristleColors = [];
  const bristle = new T.Color(), rootColor = new T.Color('#ad976d');
  for (let i=0; i<hairs.attributes.position.count; i++) {
    const u=hairs.attributes.uv.getX(i), y=hairs.attributes.position.getY(i);
    const dry = Math.max(0,(y-.17)/.19);
    bristle.set('#171814').lerp(rootColor,dry*(.54+.27*Math.sin(87*u)));
    bristleColors.push(bristle.r,bristle.g,bristle.b);
  }
  hairs.setAttribute('color',new T.Float32BufferAttribute(bristleColors,3));
  mesh(brush,hairs,new T.MeshStandardMaterial({vertexColors:true,roughness:.36}),0,0,0);
  function shaft(y: number, length: number, radius: number, mat: T.Material) {
    mesh(brush, new T.CylinderGeometry(radius * .96, radius, length, 32), mat, 0, y, 0);
  }
  shaft(.42, .14, .065, frame); shaft(1.20, 1.46, .054, bamboo); shaft(1.94, .1, .056, frame);
  for (const y of [.48, .51, 1.85]) shaft(y, .012, .057, brass);
  shaft(1.56, .025, .058, bamboo);
  const cord = mesh(brush, new T.TorusGeometry(.045, .008, 5, 18), frame, 0, 2.035, 0);
  cord.scale.y = 1.45;
  // Keep the long shadow of the resting shaft. Refresh the baked shadow
  // once as it lifts, then use a small soft contact shadow for the nib.
  const tipShadeMaterial = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { strength: { value: 0 } },
    vertexShader: `varying vec2 offset;
      void main() { offset = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 offset; uniform float strength;
      void main() { gl_FragColor = vec4(.065,.047,.036, strength * (1. - smoothstep(0.,1.,length(offset)))); }`,
  });
  const tipShade = new T.Mesh(new T.PlaneGeometry(.18,.10), tipShadeMaterial);
  tipShade.rotation.x = -Math.PI / 2;
  scene.add(tipShade);
  const stain = paperInk(); scene.add(stain.mark);
  // Compile the wash shader with the scene: otherwise its first visible pixel
  // owns a long shader compile right as the brush touches the paper.
  stain.mark.visible = true;
  const rest = new T.Vector3(2.29, .34, -.47);
  const contact = new T.Vector3(.42, .112, .39);
  const restRotation = new T.Quaternion();
  const brushAxis = v(0, 1, 0);
  const writingRotation = new T.Quaternion().setFromEuler(new T.Euler(-.28, 0, -.29));
  brush.position.copy(rest); brush.quaternion.copy(restRotation);

  scene.add(new T.HemisphereLight(OPENING.light.sky, OPENING.light.ground, OPENING.light.hemisphere));
  const sun = new T.DirectionalLight(OPENING.light.sun, OPENING.light.sunIntensity);
  // One low sun for the poster frame, the camera move and the settled desk.
  sun.position.copy(OPENING.light.position); sun.castShadow = true;
  sun.target.position.set(1, 0, 0); scene.add(sun.target);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  sun.shadow.mapSize.set(1536, 1536); sun.shadow.normalBias = .008;
  sun.shadow.bias = -.0004;
  scene.add(sun);

  const pose = { camera: new T.CatmullRomCurve3([...OPENING.camera.landscape.positions]), target: new T.CatmullRomCurve3([...OPENING.camera.landscape.targets]) };
  const closeup = new T.Vector3();
  const cameraPosition = new T.Vector3();
  const cameraTarget = new T.Vector3();
  const paperCorners = [v(-2.13,-1.43,0), v(2.13,-1.43,0), v(2.13,1.43,0), v(-2.13,1.43,0)];
  let portrait = false;
  let start = 0, began = false, settled = false, strikeAt = 0, strikeIntro = 0;
  let frameId = 0, warmed = false, visible = true, disposed = false, blackSent = false;
  let pausedAt = 0;
  let lastPaper = '';

  function layout() {
    const next = camera.aspect <= .85;
    if (next !== portrait) {
      portrait = next;
      const set = portrait ? OPENING.camera.portrait : OPENING.camera.landscape;
      pose.camera = new T.CatmullRomCurve3([...set.positions]);
      pose.target = new T.CatmullRomCurve3([...set.targets]);
    }
    table.rotation.y = portrait ? Math.PI / 2 : 0;
    sheets.rotation.y = portrait ? Math.PI / 2 : 0;
    if (portrait) {
      book.position.set(-.60, .104, -1.12); book.rotation.y = -.13;
      book.scale.setScalar(.58);
      dish.scale.setScalar(.72);
      brush.scale.setScalar(.76);
      dish.position.set(.92, .035, -1.03);
      // Keep the wash in the clear band between the plate's lower edge and
      // the dish, so neither object covers it and the close-up shows ink.
      contact.set(.12, .112, .44);
      rest.copy(dish.position).add(v(-.07, .19, .13));
    } else {
      book.position.set(-1.80, .104, -.40); book.rotation.y = -.10;
      book.scale.setScalar(.91); dish.scale.setScalar(1); brush.scale.setScalar(1);
      dish.position.set(2.34, 0, -.87);
      contact.set(.42, .112, .39);
      rest.copy(dish.position).add(v(-.06, .245, .18));
    }
    restRotation.setFromUnitVectors(brushAxis, v(portrait ? .19 : .39, .09, .94).normalize());
    if (!strikeAt) { brush.position.copy(rest); brush.quaternion.copy(restRotation); }
  }

  function setPaperFromCamera() {
    const surface = canvas.parentElement;
    if (!surface) return;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    let minX = 1, maxX = -1, minY = 1, maxY = -1;
    for (const corner of paperCorners) {
      const point = corner.clone().applyMatrix4(top.matrixWorld).project(camera);
      minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const width = (maxX - minX) * 50, height = (maxY - minY) * 50;
    const key = [cx, cy, width, height].map(n => n.toFixed(4)).join('|');
    if (key === lastPaper) return;
    lastPaper = key;
    surface.style.setProperty('--paper-cx', (50 + 50 * cx) + '%');
    surface.style.setProperty('--paper-cy', (50 - 50 * cy) + '%');
    surface.style.setProperty('--paper-w', width * .92 + '%');
    surface.style.setProperty('--paper-h', height * .90 + '%');
  }

  function cameraAt(travel: number) {
    const set = portrait ? OPENING.camera.portrait : OPENING.camera.landscape;
    pose.camera.getPoint(travel, cameraPosition);
    pose.target.getPoint(travel, cameraTarget);
    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);
    const fov = T.MathUtils.lerp(set.fov[0], set.fov[1], travel);
    if (Math.abs(camera.fov - fov) > .001) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  function draw(now: number) {
    if (disposed) return;
    cancelAnimationFrame(frameId);
    let travel = 1;
    let elapsed = 0;
    if (strikeAt) {
      elapsed = (now - strikeAt) / 1000;
      travel = strikeIntro + (1 - strikeIntro) * ease(elapsed / .46);
      cameraAt(travel);
      const push = ease((now - strikeAt - OPENING.pushMs) / (OPENING.pushEndMs - OPENING.pushMs));
      closeup.copy(contact).add(OPENING.closeup);
      camera.position.lerp(closeup, push);
      // Once the lens is on the sheet the room is off-frame; hiding it keeps
      // the close-up cheap on software renderers and slow phones.
      room.visible = push < .62;
      camera.lookAt(
        T.MathUtils.lerp(cameraTarget.x, contact.x, push),
        T.MathUtils.lerp(cameraTarget.y, contact.y, push),
        T.MathUtils.lerp(cameraTarget.z, contact.z, push),
      );
      // The brush leaves the dish, turns to a writing angle and arcs over.
      const carry = ease(elapsed / .72);
      const lift = Math.sin(Math.PI * carry) * .36 + Math.sin(Math.PI * Math.min(1, elapsed / .18)) * .07 * (1 - carry);
      brush.position.lerpVectors(rest, contact, carry);
      brush.position.y += lift;
      brush.quaternion.slerpQuaternions(restRotation, writingRotation, ease(elapsed / .6));
      // A hair of nib pressure while the wash blooms, released as it lifts.
      const press = ease((elapsed - .72) / .12) * (1 - ease((elapsed - 1.0) / .2));
      brush.position.y -= .012 * press;
      const liftOff = ease((elapsed - .97) / .34);
      brush.position.y += .52 * liftOff;
      brush.position.x += .24 * liftOff;
      tipShade.position.set(brush.position.x + .038, contact.y + .001, brush.position.z - .012);
      tipShadeMaterial.uniforms.strength.value = .31 * ease((elapsed - .47) / .22) * (1 - liftOff);
    } else {
      room.visible = true;
      travel = began ? ease((now - start - OPENING.holdMs) / (OPENING.travelMs - OPENING.holdMs)) : 0;
      if (began) cameraAt(travel);
      else { cameraAt(0); }
    }
    sunDisc.position.y = 2.36 - .20 * travel;
    (scene.fog as T.FogExp2).density = T.MathUtils.lerp(OPENING.light.fogStart, OPENING.light.fogEnd, travel);
    const inkAge = strikeAt ? elapsed - OPENING.contactMs / 1000 - OPENING.inkDelaySeconds : 0;
    stain.age.value = Math.max(0, inkAge);
    stain.mark.visible = stain.age.value > 0;
    stain.mark.position.set(contact.x, contact.y + .003, contact.z);
    if (!strikeAt && travel === 1) setPaperFromCamera();
    renderer.render(scene, camera);
    if (!settled && began && !strikeAt && travel >= 1) {
      settled = true;
      options.onSettled?.();
    }
    if (strikeAt && !blackSent && elapsed * 1000 >= OPENING.blackMs) {
      blackSent = true;
      options.onBlack?.();
    }
    if (!warmed) return;
    if (!visible) return;
    if (strikeAt) {
      if (elapsed * 1000 < OPENING.endMs) frameId = requestAnimationFrame(draw);
      return;
    }
    if (!began || travel < 1) { frameId = requestAnimationFrame(draw); return; }
    // Settled: no idle drift. A resize or a visibility change redraws once.
    cancelAnimationFrame(frameId);
  }

  function resize() {
    if (disposed) return;
    const {clientWidth: w, clientHeight: h} = canvas;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    layout();
    renderer.setSize(w, h, false);
    lastPaper = '';
    renderer.shadowMap.needsUpdate = true;
    if (warmed) draw(performance.now());
    else cameraAt(0);
  }
  canvas.addEventListener('webglcontextlost', lose);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas); resize();

  // Prewarm every shader before the first visible frame so the approach does
  // not hitch on program compilation; the loop starts only once warm.
  const warm = () => {
    if (disposed) return;
    warmed = false;
    began = false;
    settled = false;
    cameraAt(0);
    setPaperFromCamera();
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    stain.mark.visible = false;
    warmed = true;
    options.onFirstFrame?.();
  };
  renderer.compileAsync(scene, camera).then(warm, warm);

  return {
    begin() {
      if (disposed || began) return;
      began = true;
      warmed = true;
      start = performance.now();
      renderer.shadowMap.needsUpdate = true;
      draw(start);
    },
    strike() {
      if (disposed || !settled || strikeAt) return { x: 50, y: 50 };
      strikeAt = performance.now();
      strikeIntro = 1;
      brush.traverse(part => { if (part instanceof T.Mesh) part.castShadow = false; });
      renderer.shadowMap.needsUpdate = true;
      // The last second is an ink close-up ending in black; render it at a
      // lower backing resolution so the fallback timer is not held up by fill.
      renderer.setPixelRatio(.75);
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      draw(strikeAt);
      const point = contact.clone().project(camera);
      return { x: (point.x + 1) * 50, y: (1 - point.y) * 50 };
    },
    visibility(value: boolean) {
      if (disposed) return;
      visible = value;
      if (!value) {
        pausedAt = performance.now();
        cancelAnimationFrame(frameId);
        return;
      }
      if (pausedAt && began) {
        const paused = performance.now() - pausedAt;
        start += paused;
        if (strikeAt) strikeAt += paused;
      }
      pausedAt = 0;
      if (warmed) draw(performance.now());
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect(); cancelAnimationFrame(frameId);
      canvas.removeEventListener('webglcontextlost', lose);
      const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
      scene.traverse(obj => { if (obj instanceof T.Mesh) {
        geometries.add(obj.geometry);
        for (const mat of [obj.material].flat()) materials.add(mat);
      }});
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
      reflections.dispose(); textures.forEach(t => t.dispose()); sunDisc.material.dispose(); sun.shadow.dispose(); renderer.dispose();
    },
  };

  function lose(event: Event) {
    event.preventDefault();
    options.onContextLost?.(Boolean(strikeAt));
  }
}
