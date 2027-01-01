import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { rotatedSize, type Vec3 } from '../stools';
import { EDITING_AID, FALLING } from '../savePicture';

const PAUSE = 0.35; // Seconds a new stool hangs in the air before it falls
const GRAVITY = 12; // Softer than real gravity, so the fall is easy to see
const BOUNCE = 0.25; // Share of the speed kept after hitting the ground
const MIN_BOUNCE_SPEED = 0.5;

type ModelProps = {
  position: Vec3;
  rotation: Vec3;
  /** How far above its position the stool starts when it is added */
  dropHeight: number;
  selected: boolean;
  onSizeChange: (size: Vec3) => void;
  onPointerDown: (event: ThreeEvent<PointerEvent>) => void;
  onClick: (event: ThreeEvent<MouseEvent>) => void;
};

export default function Model({ position, rotation, dropHeight, selected, onSizeChange, onPointerDown, onClick }: ModelProps) {
  const { scene } = useGLTF('/Stool.glb');
      // Clone the scene graph for this specific instance safely
  const clonedScene = useMemo(() => {
    const modelClone = scene.clone()

    // 1. ROTATE THE MODEL HERE
    // Math.PI represents 180 degrees. Adjust these axes to fix your asset's orientation:
    // Examples:
    // THREE.MathUtils.degToRad(90)  -> Rotate exactly 90 degrees
    // -Math.PI / 2                  -> Rotate negative 90 degrees
    modelClone.rotation.set(-Math.PI / 2  , 0, -Math.PI / 2  ); // Change these [X, Y, Z] values as needed

    // 2. Calculate bounds AFTER rotation so the box perfectly matches the new layout
    const box = new THREE.Box3().setFromObject(modelClone);
    const size = box.getSize(new THREE.Vector3());
    // const center = box.getCenter(new THREE.Vector3());

    const maxAxis = Math.max(size.x, size.y, size.z);
    if (maxAxis > 0) {
      modelClone.scale.multiplyScalar(2 / maxAxis);
    }

    // Normalize after scaling so the full asset stays centered and rests on the floor.
    modelClone.updateMatrixWorld(true);
    const normalizedBox = new THREE.Box3().setFromObject(modelClone);
    const normalizedCenter = normalizedBox.getCenter(new THREE.Vector3());
    modelClone.position.x -= normalizedCenter.x;
    modelClone.position.y -= normalizedBox.min.y;
    modelClone.position.z -= normalizedCenter.z;
    modelClone.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(modelClone);
    const center = bounds.getCenter(new THREE.Vector3());
    modelClone.position.sub(center);
    modelClone.updateMatrixWorld(true);

    const centeredBounds = new THREE.Box3().setFromObject(modelClone);
    return {
      model: modelClone,
      size: centeredBounds.getSize(new THREE.Vector3()).toArray() as Vec3,
    };
  }, [scene]);

  useEffect(() => {
    onSizeChange(clonedScene.size);
  }, [clonedScene.size, onSizeChange]);

  const height = rotatedSize(clonedScene.size, rotation)[1];

  const fallingRef = useRef<THREE.Group>(null);
  const fall = useRef({ height: dropHeight, speed: 0, pause: PAUSE });

  useFrame((_, delta) => {
    const state = fall.current;
    if (!fallingRef.current) return;

    if (state.height > 0) {
      const step = Math.min(delta, 0.05); // Keep the fall smooth after a slow frame
      if (state.pause > 0) {
        state.pause -= step;
      } else {
        state.speed += GRAVITY * step;
        state.height -= state.speed * step;
        if (state.height <= 0) {
          const bounceSpeed = state.speed * BOUNCE;
          state.speed = -bounceSpeed;
          state.height = bounceSpeed > MIN_BOUNCE_SPEED ? 0.0001 : 0;
        }
      }
    }
    fallingRef.current.position.y = state.height;
  });

  return (
    <group position={[position[0], position[1] + height / 2, position[2]]}>
      <group name={FALLING} ref={fallingRef}>
        <group rotation={rotation}>
          <primitive
            object={clonedScene.model}
            onPointerDown={onPointerDown}
            onClick={onClick}
          />
          {selected && (
            <mesh name={EDITING_AID}>
              <boxGeometry args={clonedScene.size} />
              <meshBasicMaterial color="#2563eb" wireframe />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}
