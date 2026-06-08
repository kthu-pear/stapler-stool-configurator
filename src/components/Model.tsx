import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export default function Model({ position, onClick } : { position: [number, number, number], onClick: (e: React.MouseEvent<HTMLDivElement>) => void }) {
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

    // 3. Center X/Z and align the bottom edge perfectly to Y = 0 (the grid line floor)
    modelClone.position.set(
      modelClone.position.x - box.min.x,
      modelClone.position.y - box.min.y, 
      modelClone.position.z - box.min.z
    );

    const maxAxis = Math.max(size.x, size.y, size.z);
    if (maxAxis > 0) {
      modelClone.scale.multiplyScalar(2 / maxAxis);
    }
    return modelClone
  }, [scene]);

  return <primitive object={clonedScene} position={position} onClick={onClick} />;
}
