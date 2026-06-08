import React, { useMemo } from 'react';
import * as THREE from 'three';

export function StaplerPin(): React.JSX.Element {
    const width = 0.360;       // 360mm total outer width
    const height = 0.120;      // 120mm total outer height
    const legWidth = 0.056;    // 56mm strip/leg width
    const radius = 0.008;      // 12mm corner round (converted from 12px)
    const depth = 0.006;       // 6mm material thickness (extrusion depth)
        
    const woodenShape = useMemo(() => {
        const shape = new THREE.Shape();
       // Outer profile of the U-shape with rounded corners
        shape.moveTo(0, 0);
        shape.lineTo(0, height - radius);
        // Top-left outer corner arc (x, y, radius, startAngle, endAngle)
        shape.absarc(radius, height - radius, radius, Math.PI, Math.PI * 0.5, true); 
        shape.lineTo(width - radius, height);
        // Top-right outer corner arc
        shape.absarc(width - radius, height - radius, radius, Math.PI * 0.5, 0, true);
        shape.lineTo(width, 0);

        // Merged inner path
        shape.lineTo(width - legWidth, 0);
        // Top right corner curve
        shape.lineTo(width - legWidth, height - legWidth - radius);
        shape.absarc(width - legWidth - radius, (height - legWidth) - radius, radius, 0, Math.PI * 0.5, false); 

        // Top left corner curve
        shape.lineTo(legWidth + radius, height - legWidth);
        shape.absarc(legWidth + radius, height - legWidth - radius, radius, Math.PI * 0.5, Math.PI, false);

        shape.lineTo(legWidth, 0);

        return shape;
    }, [width, height, legWidth, radius]);
    // Calculate a dynamic pivot center so the stool rotates from its middle point
    const centerX = -width / 2;
    const centerY = -height / 2;
    const centerZ = -depth / 2;

    return (
        <mesh position={[centerX, centerY, centerZ]}>
        <extrudeGeometry args={[woodenShape, {
            depth: depth,           // Gives it a thick, wooden plank appearance
            curveSegments: 32,
            bevelEnabled: true,    // Soft bevels simulate routed wood edges
            bevelThickness: 0.001,
            bevelSize: 0.0005,
            bevelOffset: -0.0005,
            bevelSegments: 1
        }]} />
        {/* Matte, rough texture to emulate a finished wood surface */}
        <meshStandardMaterial color="#8B5A2B" roughness={0.7} metalness={0.1} />
        </mesh>
    );
}
