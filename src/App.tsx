import { useState, useEffect, useRef } from 'react'
import './App.css'
import * as THREE from 'three';

import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import TopBar from './components/TopBar'
import ConfigurationPanel from './components/ConfigurationPanel'
import IntroDialog from './components/IntroDialog'

import Model from './components/Model';

import { FiMove } from "react-icons/fi";
import { FiTarget } from "react-icons/fi";
import { TbHandMove } from "react-icons/tb";
import { PiCursorFill } from "react-icons/pi";


function App() : React.JSX.Element {
  const workspaceRef = useRef<HTMLDivElement>(null);

  const [hoverText, setHoverText] = useState<string | null>(null)
  // const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // Store the X/Y/Z positions of all models.
  const [modelPositions, setModelPositions] = useState<[number, number, number][]>([[0, 0, 0]]);
  const [modelRotations, setModelRotations] = useState<[number, number, number][]>([[0, 0, 0]]);
  const [modelHeight, setModelHeight] = useState(1);

  const [selectedModelIndex, setSelectedModelIndex] = useState<number | null>(null);

  const [activeTool, setActiveTool] = useState<"select" | "pan">("select");
  const [isShiftHeld, setIsShiftHeld] = useState(false);
  const dragOffset = useRef(new THREE.Vector2());
  const isDragging = useRef(false);

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraRef = useRef<THREE.Camera>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const SPACING = 1; // Distance to shift right

  const updateDraggedModel = (ray: THREE.Ray) => {
    if (!isDragging.current || selectedModelIndex === null) return;

    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const floorPoint = new THREE.Vector3();
    if (!ray.intersectPlane(floor, floorPoint)) return;

    setModelPositions((positions) => positions.map((position, index) => (
      index === selectedModelIndex
        ? [floorPoint.x + dragOffset.current.x, position[1], floorPoint.z + dragOffset.current.y]
        : position
    )));
  };

  const handleCanvasPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool !== "select" || isShiftHeld || event.shiftKey || !cameraRef.current) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    raycaster.current.setFromCamera(pointer, cameraRef.current);
    updateDraggedModel(raycaster.current.ray);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") setIsShiftHeld(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") setIsShiftHeld(false);
    };
    const handleWindowBlur = () => setIsShiftHeld(false);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  useEffect(() => {
    if (!controlsRef.current) return;

    if (isShiftHeld) {
      controlsRef.current.enabled = true;
      controlsRef.current.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controlsRef.current.enableRotate = true;
      controlsRef.current.enableZoom = false;
    } else if (activeTool === "pan") {
      controlsRef.current.enabled = true;
      controlsRef.current.touches.ONE = THREE.TOUCH.PAN;
      controlsRef.current.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controlsRef.current.enableRotate = false;
      controlsRef.current.enableZoom = true;
    } else {
        controlsRef.current.touches.ONE = undefined;
        controlsRef.current.mouseButtons.LEFT = undefined;
      controlsRef.current.enabled = selectedModelIndex === null;
      controlsRef.current.enableRotate = false;
      controlsRef.current.enableZoom = true;
    }

    controlsRef.current.update();
  }, [selectedModelIndex, activeTool, isShiftHeld]);

  const addStackedModel = (direction: "up" | "side") => {
    setModelPositions((prev) => {
      const anchorIndex = selectedModelIndex ?? prev.length - 1;
      const anchor = prev[anchorIndex] ?? [0, 0, 0];
      const nextPosition: [number, number, number] = direction === "up"
        ? [anchor[0], anchor[1] + modelHeight, anchor[2]]
        : [anchor[0] + SPACING, anchor[1], anchor[2]];
      setSelectedModelIndex(prev.length);
      setModelRotations((rotations) => [...rotations, [0, 0, 0]]);
      return [...prev, nextPosition];
    });
  };

  const handleStackUp = () => addStackedModel("up");
  const handleStackSide = () => addStackedModel("side");

  const flipSelectedModel = (axis: 0 | 2) => {
    if (selectedModelIndex === null) return;

    setModelRotations((rotations) => rotations.map((rotation, index) => {
      if (index !== selectedModelIndex) return rotation;
      const nextRotation: [number, number, number] = [...rotation];
      nextRotation[axis] += Math.PI;
      return nextRotation;
    }));
  };

  const handleFlipTop = () => flipSelectedModel(0);
  const handleFlipSide = () => flipSelectedModel(2);

  const handleSnapToZAxis = () => {
    if (selectedModelIndex === null) return;

    setModelPositions((positions) => positions.map((position, index) => (
      index === selectedModelIndex ? [position[0], position[1], 0] : position
    )));
  };

  return (
    <div className={`workspace-container mode-${activeTool}`} ref={workspaceRef}>
      {hoverText && <div className="tooltip">{hoverText}</div>}
      <div className="top-bar">
        <TopBar setIsDialogOpen={setIsDialogOpen} workspaceRef={workspaceRef}/>
      </div>
      {isDialogOpen && 
        <div className="dialog-overlay">
          <IntroDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />
        </div>
      }

      <ConfigurationPanel
        setHoverText={setHoverText}
        handleStackUp={handleStackUp}
        handleStackSide={handleStackSide}
        handleFlipTop={handleFlipTop}
        handleFlipSide={handleFlipSide}
        hasSelection={selectedModelIndex !== null}
      />
      
      {/* Mobile Pan Button */}
      <button 
        onTouchStart={() => setActiveTool("pan")}
        onTouchEnd={() => setActiveTool("select")}
        className={`btn-icon`}
        id="pan-joystick-btn"
        style={{
          position: 'absolute', bottom: '30px', right: '30px', zIndex: 100,
          width: '60px', height: '60px', borderRadius: '50%',
        }}
      >
        <FiMove />
      </button>

      {/* Control Buttons */}
      {/* For people who doesn't use mouse */}
      <div className="control-buttons">
        <button 
          className={`btn ${activeTool === "pan" ? 'btn-primary' : 'btn-secondary'}`}
          id="pan-btn"
          onClick={() => setActiveTool("pan")}
          
        >
          <TbHandMove />
        </button>

        <button 
          className={`btn ${activeTool === "select" ? 'btn-primary' : 'btn-secondary'}`}
          id="select-btn"
          onClick={() => setActiveTool("select")}
          style={{
            cursor: "pointer"
          }}
        >
          <PiCursorFill />
        </button>

        <button
          className="btn btn-secondary"
          onClick={handleSnapToZAxis}
          disabled={selectedModelIndex === null}
          aria-label="Snap selected object to Z=0"
          title="Snap selected object to Z=0"
        >
          <FiTarget />
        </button>
      </div>

      {/* Canvas */}
      <div className="canvas-wrapper">
        <Canvas camera={{ position: [5, 5, 5], fov: 40 }} gl={{ preserveDrawingBuffer: true }}
          onCreated={({ camera }) => { cameraRef.current = camera; }}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={() => {
            isDragging.current = false;
          }}
        >
          <ambientLight intensity={0.5} />
          <gridHelper 
            args={[30, 30, '#d1d1d1', '#dadada']} 
            position={[0, -0.01, 0]} // Kept slightly below 0 to avoid visual clipping/flickering
          />

          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.02, 0]}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (activeTool === "select" && !e.shiftKey) setSelectedModelIndex(null);
            }}
          >
            <planeGeometry args={[30, 30]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          <directionalLight position={[5, 5, 5]} intensity={1.5} />
          
          {/* Render all models based on state array */}
          {modelPositions.map(([xPosition, yPosition, zPosition], index) => (
            <Model key={index} position={[xPosition, yPosition, zPosition]} rotation={modelRotations[index] ?? [0, 0, 0]} selected={selectedModelIndex === index} onHeightChange={setModelHeight} onPointerDown={(e) => {
              e.stopPropagation();
              if (activeTool !== "select" || e.shiftKey) return;

              setSelectedModelIndex(index);
              const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
              const floorPoint = new THREE.Vector3();
              if (e.ray.intersectPlane(floor, floorPoint)) {
                dragOffset.current.set(xPosition - floorPoint.x, zPosition - floorPoint.z);
              }
              isDragging.current = true;
            }} onClick={(e) => {
              e.stopPropagation();
              if (activeTool === "select") {
                setSelectedModelIndex(index);
              }
            }} />
          ))}
          <OrbitControls makeDefault 
            ref={controlsRef}
            enableDamping={true} 
            dampingFactor={0.05} 
            target={[0, 0, 0]} 

            mouseButtons={{
              LEFT: undefined,
              MIDDLE: THREE.MOUSE.PAN,  // Middle wheel press zooms (or leave empty if wheel scroll is enough)
            }}

            touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}

          />
        </Canvas>
      </div>
    </div>
    
  );
}

export default App
