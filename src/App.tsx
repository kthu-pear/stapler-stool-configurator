import { useState, useEffect, useReducer, useRef, useCallback } from 'react'
import './App.css'
import * as THREE from 'three';

import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import TopBar from './components/TopBar'
import ConfigurationPanel from './components/ConfigurationPanel'
import IntroDialog from './components/IntroDialog'
import SaveDialog from './components/SaveDialog'

import Model from './components/Model';
import { findRestingHeight, findVacantPosition, rotateStools, stoolBox, withGroupMembers, type Vec3 } from './stools';
import { historyReducer } from './history';
import { EDITING_AID, renderDesign } from './savePicture';

import { FiMove } from "react-icons/fi";
import { FiTarget } from "react-icons/fi";
import { TbHandMove } from "react-icons/tb";
import { PiArrowClockwise, PiArrowCounterClockwise, PiCursorFill } from "react-icons/pi";


const CLICK_DISTANCE = 4; // Pixels the pointer may move and still count as a click

/** Where a pointer ray meets the floor */
function getFloorPoint(ray: THREE.Ray): THREE.Vector3 | null {
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  return ray.intersectPlane(floor, new THREE.Vector3());
}

function App() : React.JSX.Element {
  const [hoverText, setHoverText] = useState<string | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  // A picture of the design while the save dialog is open
  const [savedDesign, setSavedDesign] = useState<HTMLCanvasElement | null>(null);
  const [configurationName, setConfigurationName] = useState("");

  const [{ stools, past, future }, dispatch] = useReducer(historyReducer, {
    past: [],
    stools: [{ id: 0, position: [0, 0, 0], rotation: [0, 0, 0], groupId: null }],
    future: [],
  });
  const canUndo = past.length > 0;
  const canRedo = future.length > 0;
  const nextId = useRef(1);
  // Known once the 3D model has loaded
  const [stoolSize, setStoolSize] = useState<Vec3 | null>(null);

  // The stool added last, and how far it falls before it lands
  const [drop, setDrop] = useState<{ id: number; height: number } | null>(null);

  // The last id is the most recently selected stool. Groups are always selected as a whole.
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const hasSelection = selectedIds.length > 0;

  const [activeTool, setActiveTool] = useState<"select" | "pan">("select");
  const [isShiftHeld, setIsShiftHeld] = useState(false);
  const drag = useRef<{
    start: THREE.Vector3;
    startX: number;
    startY: number;
    positions: Map<number, Vec3>;
    hasMoved: boolean;
  } | null>(null);

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraRef = useRef<THREE.Camera>(null);
  const rendererRef = useRef<{ gl: THREE.WebGLRenderer; scene: THREE.Scene }>(null);
  const raycaster = useRef(new THREE.Raycaster());

  const updateDraggedStools = (ray: THREE.Ray) => {
    if (!drag.current) return;

    const { start, positions } = drag.current;
    const floorPoint = getFloorPoint(ray);
    if (!floorPoint) return;

    const dx = floorPoint.x - start.x;
    const dz = floorPoint.z - start.z;
    dispatch({ type: 'drag', move: (stool) => {
      const from = positions.get(stool.id);
      return from ? { ...stool, position: [from[0] + dx, from[1], from[2] + dz] } : stool;
    } });
  };

  const handleCanvasPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool !== "select" || isShiftHeld || event.shiftKey || !cameraRef.current || !drag.current) return;

    if (!drag.current.hasMoved) {
      const distance = Math.hypot(event.clientX - drag.current.startX, event.clientY - drag.current.startY);
      if (distance <= CLICK_DISTANCE) return;
      drag.current.hasMoved = true;
      dispatch({ type: 'startDrag' });
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    raycaster.current.setFromCamera(pointer, cameraRef.current);
    updateDraggedStools(raycaster.current.ray);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") setIsShiftHeld(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") setIsShiftHeld(false);
    };
    const handleWindowBlur = () => setIsShiftHeld(false);
    // Listen on the window so a drag also ends when released outside the canvas
    const handlePointerUp = () => { drag.current = null; };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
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
      controlsRef.current.enabled = !hasSelection;
      controlsRef.current.enableRotate = false;
      controlsRef.current.enableZoom = true;
    }

    controlsRef.current.update();
  }, [hasSelection, activeTool, isShiftHeld]);

  const addStool = (direction: "up" | "side") => {
    if (!stoolSize) return;

    const anchorId = selectedIds[selectedIds.length - 1];
    const anchor = stools.find((stool) => stool.id === anchorId) ?? stools[stools.length - 1];
    const spot = findVacantPosition(stools, anchor, direction, stoolSize);
    const rotation = anchor?.rotation ?? [0, 0, 0];
    const id = nextId.current++;

    // Store where the stool lands. The fall itself is only an animation.
    const restingHeight = direction === "side"
      ? findRestingHeight(stools, { position: spot, rotation }, stoolSize)
      : spot[1];
    const position: Vec3 = [spot[0], restingHeight, spot[2]];
    setDrop({ id, height: spot[1] - restingHeight });
    dispatch({ type: 'edit', stools: [...stools, { id, position, rotation, groupId: null }] });
    setSelectedIds([id]);
  };

  const handleStackUp = () => addStool("up");
  const handleStackSide = () => addStool("side");

  const flipSelected = (axis: "x" | "y", angle: number) => {
    if (!stoolSize) return;
    dispatch({ type: 'edit', stools: rotateStools(stools, selectedIds, axis, angle, stoolSize) });
  };

  const handleFlipTop = () => flipSelected("x", Math.PI);
  // Y points up, so the stool turns on the spot and stays flat
  const handleFlipSide = () => flipSelected("y", Math.PI / 2);

  const selectedStools = stools.filter((stool) => selectedIds.includes(stool.id));
  const canUngroup = selectedStools.some((stool) => stool.groupId !== null);
  const canGroup = selectedStools.length > 1
    && selectedStools.some((stool) => stool.groupId === null || stool.groupId !== selectedStools[0].groupId);

  const setSelectedGroup = (groupId: number | null) => {
    dispatch({
      type: 'edit',
      stools: stools.map((stool) => selectedIds.includes(stool.id) ? { ...stool, groupId } : stool),
    });
  };

  const handleGroup = () => setSelectedGroup(nextId.current++);
  const handleUngroup = () => setSelectedGroup(null);

  const handleDelete = useCallback(() => {
    drag.current = null;
    dispatch({ type: 'edit', stools: stools.filter((stool) => !selectedIds.includes(stool.id)) });
    setSelectedIds([]);
  }, [stools, selectedIds]);

  const stepHistory = useCallback((type: 'undo' | 'redo') => {
    drag.current = null;
    dispatch({ type });
    setDrop(null); // A stool that comes back is already on the ground
    // Groups and stools may differ in the restored state
    setSelectedIds([]);
  }, []);

  useEffect(() => {
    if (isDialogOpen || savedDesign) return;

    const handleShortcut = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey) {
        const key = event.key.toLowerCase();
        if (key !== "z" && key !== "y") return;
        event.preventDefault();
        stepHistory(key === "y" || event.shiftKey ? "redo" : "undo");
        return;
      }
      if (!hasSelection) return;
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      event.preventDefault();
      handleDelete();
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [hasSelection, isDialogOpen, savedDesign, handleDelete, stepHistory]);

  const handleSave = () => {
    if (!stoolSize || !rendererRef.current || !cameraRef.current || stools.length === 0) return;

    const { gl, scene } = rendererRef.current;
    const bounds = stools.reduce((box, stool) => box.union(stoolBox(stool, stoolSize)), new THREE.Box3());
    setSavedDesign(renderDesign(gl, scene, cameraRef.current, bounds));
  };

  const closeSaveDialog = useCallback(() => setSavedDesign(null), []);

  // Keep the clicked stool last, so new stools are added next to it
  const selectStool = (id: number) => {
    const unit = withGroupMembers(stools, [id]);
    return [...unit.filter((member) => member !== id), id];
  };

  const toggleStool = (id: number) => {
    const unit = selectStool(id);
    setSelectedIds(selectedIds.includes(id)
      ? selectedIds.filter((selected) => !unit.includes(selected))
      : [...selectedIds, ...unit]);
  };

  const handleSnapToZAxis = () => {
    // Move the selection as one piece, led by the last selected stool
    const lead = stools.find((stool) => stool.id === selectedIds[selectedIds.length - 1]);
    if (!lead || lead.position[2] === 0) return;

    const shift = lead.position[2];
    dispatch({
      type: 'edit',
      stools: stools.map((stool) => {
        const [x, y, z] = stool.position;
        return selectedIds.includes(stool.id) ? { ...stool, position: [x, y, z - shift] } : stool;
      }),
    });
  };

  return (
    <div className={`workspace-container mode-${activeTool}`}>
      {hoverText && <div className="tooltip">{hoverText}</div>}
      <div className="top-bar">
        <TopBar setIsDialogOpen={setIsDialogOpen} handleSave={handleSave} canSave={stoolSize !== null && stools.length > 0} />
      </div>
      {isDialogOpen && 
        <div className="dialog-overlay">
          <IntroDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />
        </div>
      }

      {savedDesign &&
        <div className="dialog-overlay">
          <SaveDialog
            design={savedDesign}
            stoolCount={stools.length}
            name={configurationName}
            setName={setConfigurationName}
            onClose={closeSaveDialog}
          />
        </div>
      }

      <ConfigurationPanel
        setHoverText={setHoverText}
        handleStackUp={handleStackUp}
        handleStackSide={handleStackSide}
        handleFlipTop={handleFlipTop}
        handleFlipSide={handleFlipSide}
        handleGroup={handleGroup}
        handleUngroup={handleUngroup}
        handleDelete={handleDelete}
        canAdd={stoolSize !== null}
        hasSelection={hasSelection}
        canGroup={canGroup}
        canUngroup={canUngroup}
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
          disabled={!hasSelection}
          aria-label="Snap selected object to Z=0"
          title="Snap selected object to Z=0"
        >
          <FiTarget />
        </button>

        <button
          className="btn btn-secondary"
          onClick={() => stepHistory("undo")}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo"
        >
          <PiArrowCounterClockwise />
        </button>

        <button
          className="btn btn-secondary"
          onClick={() => stepHistory("redo")}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo"
        >
          <PiArrowClockwise />
        </button>
      </div>

      {/* Canvas */}
      <div className="canvas-wrapper">
        <Canvas camera={{ position: [5, 5, 5], fov: 40 }} gl={{ preserveDrawingBuffer: true }}
          onCreated={({ camera, gl, scene }) => {
            cameraRef.current = camera;
            rendererRef.current = { gl, scene };
          }}
          onPointerMove={handleCanvasPointerMove}
        >
          <ambientLight intensity={0.5} />
          <gridHelper 
            name={EDITING_AID}
            args={[30, 30, '#d1d1d1', '#dadada']} 
            position={[0, -0.01, 0]} // Kept slightly below 0 to avoid visual clipping/flickering
          />

          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.02, 0]}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (activeTool === "select" && !e.shiftKey) setSelectedIds([]);
            }}
          >
            <planeGeometry args={[30, 30]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          <directionalLight position={[5, 5, 5]} intensity={1.5} />
          
          {stools.map(({ id, position, rotation }) => (
            <Model key={id} position={position} rotation={rotation} dropHeight={drop?.id === id ? drop.height : 0} selected={selectedIds.includes(id)} onSizeChange={setStoolSize} onPointerDown={(e) => {
              e.stopPropagation();
              if (activeTool !== "select" || e.shiftKey || e.button !== 0) return;

              const dragIds = selectedIds.includes(id) ? selectedIds : selectStool(id);
              setSelectedIds(dragIds);

              const start = getFloorPoint(e.ray);
              if (!start) return;
              drag.current = {
                start,
                startX: e.nativeEvent.clientX,
                startY: e.nativeEvent.clientY,
                hasMoved: false,
                positions: new Map(stools.filter((stool) => dragIds.includes(stool.id)).map((stool) => [stool.id, stool.position])),
              };
            }} onClick={(e) => {
              e.stopPropagation();
              // Ignore the click that ends a drag or a Shift-drag camera turn
              if (activeTool !== "select" || e.delta > CLICK_DISTANCE) return;

              if (e.shiftKey) toggleStool(id);
              else setSelectedIds(selectStool(id));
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
