import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';

type ModelProps = {
  position: [number, number, number];
  rotation: [number, number, number];
  selected: boolean;
  onHeightChange: (height: number) => void;
  onPointerDown: (event: ThreeEvent<PointerEvent>) => void;
  onClick: (event: ThreeEvent<MouseEvent>) => void;
};

export default function Model({ position, rotation, selected, onHeightChange, onPointerDown, onClick }: ModelProps) {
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
      size: centeredBounds.getSize(new THREE.Vector3()),
    };
  }, [scene]);

  useEffect(() => {
    onHeightChange(clonedScene.size.y);
  }, [clonedScene.size.y, onHeightChange]);

  return (
    <group position={[position[0], position[1] + clonedScene.size.y / 2, position[2]]}>
      <group rotation={rotation}>
        <primitive
          object={clonedScene.model}
          onPointerDown={onPointerDown}
          onClick={onClick}
        />
        {selected && (
          <mesh>
            <boxGeometry args={[clonedScene.size.x, clonedScene.size.y, clonedScene.size.z]} />
            <meshBasicMaterial color="#2563eb" wireframe />
          </mesh>
        )}
      </group>
    </group>
  );
}
