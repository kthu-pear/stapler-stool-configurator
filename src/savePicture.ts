import * as THREE from 'three';

const WIDTH = 1600;
const HEIGHT = 1200;
const MARGIN = 80;
const DESIGN_TOP = 220;
const DESIGN_HEIGHT = 860;
const FONT = "'Space Grotesk', sans-serif";

/** Objects with this name help with editing and are left out of the saved picture. */
export const EDITING_AID = 'editing-aid';
/** Groups with this name are offset while a stool falls. Saved pictures show it landed. */
export const FALLING = 'falling';

/** Render only the stools, seen from the current angle and zoomed to fit. */
export function renderDesign(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  viewCamera: THREE.Camera,
  bounds: THREE.Box3,
): HTMLCanvasElement {
  const width = WIDTH - MARGIN * 2;
  const camera = new THREE.PerspectiveCamera(40, width / DESIGN_HEIGHT, 0.01, 10000);
  camera.quaternion.copy(viewCamera.quaternion);

  // Move back just far enough for every corner of the design to be in view
  const center = bounds.getCenter(new THREE.Vector3());
  const toCamera = camera.quaternion.clone().invert();
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanH = tanV * camera.aspect;
  let distance = 0;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const corner = new THREE.Vector3(x, y, z).sub(center).applyQuaternion(toCamera);
        distance = Math.max(distance, Math.abs(corner.x) / tanH + corner.z, Math.abs(corner.y) / tanV + corner.z);
      }
    }
  }
  camera.position.set(0, 0, distance * 1.05).applyQuaternion(camera.quaternion).add(center);

  const design = document.createElement('canvas');
  design.width = width;
  design.height = DESIGN_HEIGHT;

  const hidden: THREE.Object3D[] = [];
  scene.traverse((object) => {
    if (object.name === EDITING_AID && object.visible) hidden.push(object);
    if (object.name === FALLING) object.position.y = 0; // The next frame continues the fall
  });
  const size = gl.getSize(new THREE.Vector2());
  const pixelRatio = gl.getPixelRatio();

  try {
    hidden.forEach((object) => { object.visible = false; });
    gl.setPixelRatio(1);
    gl.setSize(width, DESIGN_HEIGHT, false);
    gl.render(scene, camera);
    design.getContext('2d')!.drawImage(gl.domElement, 0, 0);
  } finally {
    hidden.forEach((object) => { object.visible = true; });
    gl.setPixelRatio(pixelRatio);
    gl.setSize(size.x, size.y, false);
    gl.render(scene, viewCamera);
  }
  return design;
}

/** Lay out the saved picture: name, details, then the design. */
export function drawPicture(canvas: HTMLCanvasElement, design: HTMLCanvasElement, name: string, stoolCount: number) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d')!;

  context.fillStyle = '#ededed';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.drawImage(design, MARGIN, DESIGN_TOP);

  // Shrink long names so they stay on one line
  let fontSize = 72;
  do {
    context.font = `700 ${fontSize}px ${FONT}`;
    fontSize -= 2;
  } while (fontSize > 24 && context.measureText(name).width > WIDTH - MARGIN * 2);
  context.fillStyle = '#111827';
  context.fillText(name, MARGIN, 140, WIDTH - MARGIN * 2);

  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  context.font = `500 30px ${FONT}`;
  context.fillStyle = '#6b7280';
  context.fillText(`${stoolCount} ${stoolCount === 1 ? 'stool' : 'stools'} · ${date}`, MARGIN, 194);
  context.fillText('Stapler Stool Configurator', MARGIN, HEIGHT - 56);
}

/** Turn a configuration name into a file name that works on every system. */
export function toFileName(name: string): string {
  // eslint-disable-next-line no-control-regex
  const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^[.\s]+|[.\s]+$/g, '');
  return `${safe || 'Stapler stool configuration'}.png`;
}
