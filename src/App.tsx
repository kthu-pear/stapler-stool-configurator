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
import { TbHandMove } from "react-icons/tb";
import { PiCursorFill } from "react-icons/pi";


function App() : React.JSX.Element {
  const workspaceRef = useRef<HTMLDivElement>(null);

  const [hoverText, setHoverText] = useState<string | null>(null)
  // const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // Store the X positions of all duplicated models
  const [modelPositions, setModelPositions] = useState<number[]>([0]);

  const [selectedModelIndex, setSelectedModelIndex] = useState<number | null>(null);

  const [activeTool, setActiveTool] = useState<"select" | "pan">("select");

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const SPACING = 1; // Distance to shift right

  useEffect(() => {
    if (!controlsRef.current) return;
    
    if (activeTool === "pan") {
      // Pan mode active
      controlsRef.current.enabled = true;
      controlsRef.current.touches.ONE = THREE.TOUCH.PAN;
      controlsRef.current.mouseButtons.LEFT = THREE.MOUSE.PAN;

      controlsRef.current.enableRotate = false; // Disable rotation when pan tool is active
    } else {
        controlsRef.current.touches.ONE = undefined;
        controlsRef.current.mouseButtons.LEFT = undefined;
        if (selectedModelIndex !== null) {
          controlsRef.current.enabled = false; // Turn camera tracking off so moving finger moves selection instead of screen
        } else {
          controlsRef.current.enabled = true;
          controlsRef.current.enableRotate = false;
        }
    }

    controlsRef.current.update();
  }, [selectedModelIndex, activeTool]);

  const handleDuplicate = () => {
    setModelPositions((prev) => {
      const lastX = prev[prev.length - 1];
      return [...prev, lastX + SPACING];
    });
  };

  const handleRemove = () => {
    setModelPositions((prev) => {
      return prev.slice(0, -1); // Remove the last position
    });
    setSelectedModelIndex(null);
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

      <ConfigurationPanel setHoverText={setHoverText} handleDuplicate={handleDuplicate} handleRemove={handleRemove} />
      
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
      </div>

      {/* Canvas */}
      <div className="canvas-wrapper">
        <Canvas camera={{ position: [5, 5, 5], fov: 40 }} gl={{ preserveDrawingBuffer: true }} 
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && activeTool === "select") {
              setSelectedModelIndex(null);
            }
          }}
        >
          <ambientLight intensity={0.5} />
          <gridHelper 
            args={[30, 30, '#d1d1d1', '#dadada']} 
            position={[0, -0.01, 0]} // Kept slightly below 0 to avoid visual clipping/flickering
          />

          <directionalLight position={[5, 5, 5]} intensity={1.5} />
          
          {/* Render all models based on state array */}
          {modelPositions.map((xPosition, index) => (
            <Model key={index} position={[xPosition, 0, 0]} onClick={(e) => {
              e.stopPropagation();
              if (activeTool === "select") {
                setSelectedModelIndex(selectedModelIndex === index ? null : index);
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
