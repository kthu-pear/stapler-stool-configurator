import * as THREE from 'three';

export type Vec3 = [number, number, number];

export interface Stool {
  id: number;
  /** Center of the stool on X/Z, and its lowest point on Y. */
  position: Vec3;
  rotation: Vec3;
  groupId: number | null;
}

// Touching faces are not a collision, and the model's size is not perfectly round.
const TOLERANCE = 0.01;

/** Size of the stool's bounding box once it is rotated. */
export function rotatedSize(size: Vec3, rotation: Vec3): Vec3 {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).elements;
  const along = (row: number) =>
    Math.abs(e[row]) * size[0] + Math.abs(e[row + 4]) * size[1] + Math.abs(e[row + 8]) * size[2];
  return [along(0), along(1), along(2)];
}

export function stoolBox({ position: [x, y, z], rotation }: Pick<Stool, 'position' | 'rotation'>, size: Vec3): THREE.Box3 {
  const [width, height, depth] = rotatedSize(size, rotation);
  return new THREE.Box3(
    new THREE.Vector3(x - width / 2, y, z - depth / 2),
    new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
  );
}

function overlaps(a: THREE.Box3, b: THREE.Box3, axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z']): boolean {
  return axes.every(
    (axis) => a.min[axis] < b.max[axis] - TOLERANCE && b.min[axis] < a.max[axis] - TOLERANCE,
  );
}

/** Find the first free spot for a copy of the anchor above or beside it, moving past any stool in the way. */
export function findVacantPosition(
  stools: Stool[],
  anchor: Stool | undefined,
  direction: 'up' | 'side',
  size: Vec3,
): Vec3 {
  if (!anchor) return [0, 0, 0];

  const boxes = stools.map((stool) => stoolBox(stool, size));
  const anchorBox = stoolBox(anchor, size);
  const { rotation } = anchor;
  const halfWidth = rotatedSize(size, rotation)[0] / 2;
  const position: Vec3 = direction === 'up'
    ? [anchor.position[0], anchorBox.max.y, anchor.position[2]]
    : [anchorBox.max.x + halfWidth, anchor.position[1], anchor.position[2]];

  // Every pass moves beyond at least one stool, so this always ends.
  for (;;) {
    const candidate = stoolBox({ position, rotation }, size);
    const blockers = boxes.filter((box) => overlaps(candidate, box));
    if (blockers.length === 0) return position;

    if (direction === 'up') {
      position[1] = Math.max(...blockers.map((box) => box.max.y));
    } else {
      position[0] = Math.max(...blockers.map((box) => box.max.x)) + halfWidth;
    }
  }
}

/** How high a stool rests at this spot: on the highest stool below it, or on the floor. */
export function findRestingHeight(stools: Stool[], spot: Pick<Stool, 'position' | 'rotation'>, size: Vec3): number {
  const box = stoolBox(spot, size);
  const tops = stools
    .map((stool) => stoolBox(stool, size))
    .filter((other) => other.max.y <= box.min.y + TOLERANCE && overlaps(box, other, ['x', 'z']))
    .map((other) => other.max.y);
  return Math.max(0, ...tops);
}

/** Add every stool that shares a group with one of the given stools. */
export function withGroupMembers(stools: Stool[], ids: number[]): number[] {
  const groups = new Set(
    stools.filter((stool) => ids.includes(stool.id) && stool.groupId !== null).map((stool) => stool.groupId),
  );
  return stools.filter((stool) => ids.includes(stool.id) || groups.has(stool.groupId)).map((stool) => stool.id);
}

/**
 * Turn the selected stools around a world axis. A group turns as one piece so its
 * arrangement is kept; other stools turn in place. Each keeps its lowest point.
 */
export function rotateStools(
  stools: Stool[],
  selectedIds: number[],
  axis: 'x' | 'y',
  angle: number,
  size: Vec3,
): Stool[] {
  const turn = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, 0),
    angle,
  );

  const units = new Map<string, Stool[]>();
  for (const stool of stools) {
    if (!selectedIds.includes(stool.id)) continue;
    const key = stool.groupId === null ? `stool-${stool.id}` : `group-${stool.groupId}`;
    units.set(key, [...(units.get(key) ?? []), stool]);
  }

  const turned = new Map<number, Stool>();
  for (const unit of units.values()) {
    const unitBox = unit.reduce((box, stool) => box.union(stoolBox(stool, size)), new THREE.Box3());
    const pivot = unitBox.getCenter(new THREE.Vector3());

    const moved = unit.map((stool) => {
      const center = stoolBox(stool, size).getCenter(new THREE.Vector3())
        .sub(pivot).applyQuaternion(turn).add(pivot);
      const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(...stool.rotation)).premultiply(turn);
      const euler = new THREE.Euler().setFromQuaternion(quaternion);
      const rotation: Vec3 = [euler.x, euler.y, euler.z];
      const position: Vec3 = [center.x, center.y - rotatedSize(size, rotation)[1] / 2, center.z];
      return { ...stool, position, rotation };
    });

    const lift = unitBox.min.y - Math.min(...moved.map((stool) => stool.position[1]));
    for (const stool of moved) {
      const [x, y, z] = stool.position;
      turned.set(stool.id, { ...stool, position: [x, y + lift, z] });
    }
  }

  return stools.map((stool) => turned.get(stool.id) ?? stool);
}
