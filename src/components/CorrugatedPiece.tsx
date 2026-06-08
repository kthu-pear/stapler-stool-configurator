import React, { useMemo, useCallback } from 'react';
import * as THREE from 'three';

export default function CorrugatedPiece(): React.JSX.Element {
    // --- 主体尺寸配置 (米) ---
    const width = 0.360;       // 360mm 总宽
    const height = 0.120;      // 120mm 腿高
    const legWidth = 0.056;    // 56mm 单元基准宽度 / 深度
    const radius = 0.008;      // 8mm corner round

    // --- 材料配置 (米) ---
    const materialConfig = {
        fluteHeightLayer1: 0.004,      // 4mm - first corrugated layer
        fluteHeightLayer2: 0.003,      // 3mm - second corrugated layer
        paperThickness: 0.0004,        // 0.4mm - paper backing
        flatLayerThickness: 0.0001,    // thickness of flat cardboard layers
    };

    // 动态计算：中间顶部到底需要塞入多少个完整的 56mm 积木块
    // 360mm 扣除左右各 56mm 的腿，还剩下 248mm 空间
    const remainingWidth = width - (legWidth * 2); 
    const idealSegmentsCount = Math.floor(remainingWidth / legWidth);

    // 动态拉伸算法：让剩下的 4 个积木分摊 248mm 空间，保证两边和双腿绝对无缝贴合
    const topSegmentWidth = remainingWidth / idealSegmentsCount;

    const flatStaplerShape = useMemo(() => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(0, height - radius);
        shape.absarc(radius, height - radius, radius, Math.PI, Math.PI * 0.5, true); 
        shape.lineTo(width - radius, height);
        shape.absarc(width - radius, height - radius, radius, Math.PI * 0.5, 0, true);
        shape.lineTo(width, 0);

        shape.lineTo(width - legWidth, 0);
        shape.lineTo(width - legWidth, height - legWidth - radius);
        shape.absarc(width - legWidth - radius, (height - legWidth) - radius, radius, 0, Math.PI * 0.5, false); 

        shape.lineTo(legWidth + radius, height - legWidth);
        shape.absarc(legWidth + radius, height - legWidth - radius, radius, Math.PI * 0.5, Math.PI, false);

        shape.lineTo(legWidth, 0);

        return shape;
    }, [width, height, legWidth, radius]);

    // Factory function: Create wave ribbon shape with custom dimensions and flute height
    const createWavyRibbon = useCallback((ribbonWidth: number, fluteHeight: number) => {
        const shape = new THREE.Shape();
        const pitch = ribbonWidth / 7;
        const totalCycles = ribbonWidth / pitch;

        shape.moveTo(0, 0);
        for (let i = 0; i < totalCycles; i++) {
            const startX = i * pitch;
            shape.quadraticCurveTo(startX + pitch * 0.25, fluteHeight, startX + pitch * 0.5, fluteHeight);
            shape.quadraticCurveTo(startX + pitch * 0.75, 0, startX + pitch, 0);
        }

        shape.lineTo(totalCycles * pitch, -materialConfig.paperThickness);

        for (let i = totalCycles - 1; i >= 0; i--) {
            const startX = i * pitch;
            shape.quadraticCurveTo(startX + pitch * 0.75, fluteHeight - materialConfig.paperThickness, startX + pitch * 0.5, fluteHeight - materialConfig.paperThickness);
            shape.quadraticCurveTo(startX + pitch * 0.25, -materialConfig.paperThickness, startX, -materialConfig.paperThickness);
        }

        shape.lineTo(0, 0);
        return shape;
    }, [materialConfig.paperThickness]);

    // Pre-generate wave ribbon shapes with different flute heights
    const wavyRibbon = useMemo(() => createWavyRibbon(legWidth, materialConfig.fluteHeightLayer1), [legWidth, materialConfig.fluteHeightLayer1, createWavyRibbon]);
    const wavyRibbonSmall = useMemo(() => createWavyRibbon(legWidth, materialConfig.fluteHeightLayer2), [legWidth, materialConfig.fluteHeightLayer2, createWavyRibbon]);
    const topWavyRibbon = useMemo(() => createWavyRibbon(topSegmentWidth, materialConfig.fluteHeightLayer1), [topSegmentWidth, materialConfig.fluteHeightLayer1, createWavyRibbon]);
    const topWavyRibbonSmall = useMemo(() => createWavyRibbon(topSegmentWidth, materialConfig.fluteHeightLayer2), [topSegmentWidth, materialConfig.fluteHeightLayer2, createWavyRibbon]);

    // 居中偏移量计算
    const centerX = -width / 2;
    const centerY = -height / 2;
    const centerZ = -legWidth / 2;

    // Helper: Render a flat cardboard layer
    const renderFlatLayer = (position: [number, number, number]) => (
        <mesh position={position}>
            <extrudeGeometry args={[flatStaplerShape, {
                depth: materialConfig.flatLayerThickness,
                curveSegments: 32,
                bevelEnabled: true,
                bevelThickness: 0.00,
                bevelSize: 0.0001,
                bevelOffset: -0.0001,
                bevelSegments: 1
            }]} />
            <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
    );

    const bevelSettings = {
        bevelEnabled: true,
        bevelSegments: 1,      // Higher numbers = smoother curve
        bevelSteps: 1,
        bevelSize: 0.0001,        // How far out the rounding extends horizontally
        bevelOffset: -0.0001,
        bevelThickness: 0.001,   // How far out the rounding extends along the depth axis
    };
    
    // Helper: Render horizontal U-shaped flute layer as single mesh
    const renderHorizontalFluteLayer = (position: [number, number, number], flatStaplerShape: THREE.Shape) => {
        
        return (
        <>
            <mesh position={[position[0], position[1], position[2] - materialConfig.flatLayerThickness*10]} rotation={[Math.PI / 2, Math.PI / 2, 0]}>
                <extrudeGeometry args={[flatStaplerShape, { depth: width, ...bevelSettings }]} />
                <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[position[0] + width - legWidth, position[1] - legWidth, position[2]]} rotation={[Math.PI / 2, Math.PI / 2, 0]}>
                <extrudeGeometry args={[flatStaplerShape, { depth: legWidth, ...bevelSettings }]} />
                <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            
            <mesh position={[position[0], position[1] - legWidth, position[2]]} rotation={[Math.PI / 2, Math.PI / 2, 0]}>
                <extrudeGeometry args={[flatStaplerShape, { depth: legWidth, ...bevelSettings }]} />
                <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            
        </>
    )};

    // Helper: Render flute layers (left leg + center segments + right leg)
    const renderFluteLayers = (basePosition: [number, number, number], flutedRibbons: { leg: THREE.Shape; top: THREE.Shape }, isVertical: boolean, rotation: [number, number, number]) => {
        return (
            <>
                {/* Left leg */}
                <mesh position={[basePosition[0], basePosition[1], basePosition[2]]} rotation={rotation}>
                    <extrudeGeometry args={[flutedRibbons.leg, { depth: height - (bevelSettings.bevelThickness * 2) + materialConfig.flatLayerThickness, ...bevelSettings }]} />
                    <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
                </mesh>

                {/* Center segments */}
                {Array.from({ length: idealSegmentsCount }).map((_, index) => {
                    const posX = legWidth + index * topSegmentWidth;
                    const centerDepth = isVertical ? topSegmentWidth - 0.006 : topSegmentWidth;
                    const centerPosition = isVertical 
                        ? [posX, height + 0.008, basePosition[2]]
                        : [basePosition[0], height + 0.008, posX];
                    return (
                        <mesh 
                            key={index} 
                            position={centerPosition as [number, number, number]}
                            rotation={rotation}
                        >
                            <extrudeGeometry args={[flutedRibbons.top, { 
                                depth: centerDepth,
                                ...bevelSettings
                            }]} />
                            <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
                        </mesh>
                    );
                })}

                {/* Right leg */}
                <mesh position={[width - legWidth + basePosition[0], height - legWidth*2 - radius + basePosition[1], basePosition[2]]} rotation={rotation}>
                    <extrudeGeometry args={[flutedRibbons.leg, { depth: height , ...bevelSettings }]} />
                    <meshStandardMaterial color="#C19A6B" roughness={0.95} side={THREE.DoubleSide} />
                </mesh>
            </>
        );
    };

    return (
        <group position={[centerX, centerY, centerZ]}>
            {/* Vertical cardboard piece (flute up - view from top sees holes) */}
            <group>
                {/* Layer 1: Flat */}
                {renderFlatLayer([0, height - legWidth, 0])}

                {/* Layer 2: Flute (4mm amplitude) */}
                {renderFluteLayers(
                    [0, height - legWidth, 0],
                    { leg: wavyRibbon, top: topWavyRibbon },
                    true,
                    [-Math.PI / 2, 0, 0]
                )}

                {/* Layer 3: Flat */}
                {renderFlatLayer([0, height - legWidth, -materialConfig.fluteHeightLayer1])}

                {/* Layer 4: Flute (3mm amplitude) */}
                {renderFluteLayers(
                    [0, height - legWidth, -materialConfig.fluteHeightLayer1],
                    { leg: wavyRibbonSmall, top: topWavyRibbonSmall },
                    true,
                    [-Math.PI / 2, 0, 0]
                )}

                {/* Layer 5: Flat */}
                {renderFlatLayer([0, height - legWidth, -materialConfig.fluteHeightLayer1 * 2])}
            </group>

            {/* Horizontal cardboard piece (flute on side - view on side sees holes) */}
            <group>
                {/* Layer 1: Flat */}
                {renderFlatLayer([0, height - legWidth, 0.01])}

                {/* Layer 2: Flute (4mm amplitude) - single mesh spans full width */}
                {renderHorizontalFluteLayer([0, height + 0.008, 0.006], wavyRibbon)}

                {/* Layer 3: Flat */}
                {renderFlatLayer([0, height - legWidth, 0.01 - materialConfig.fluteHeightLayer1])}

                {/* Layer 4: Flute (3mm amplitude) - single mesh spans full width */}
                {renderHorizontalFluteLayer([0, height + 0.008, 0.006 - materialConfig.fluteHeightLayer2], wavyRibbonSmall)}

                {/* Layer 5: Flat */}
                {renderFlatLayer([0, height - legWidth, 0.01 - materialConfig.fluteHeightLayer1 - materialConfig.fluteHeightLayer2 - materialConfig.flatLayerThickness])}
            </group>
        </group>
    );
}
