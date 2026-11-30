import React, { useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

function Bone({ length, radius = 0.075, color = "#d9c6a9", position = [0, 0, 0] }) {
  return <mesh position={position} castShadow><capsuleGeometry args={[radius, Math.max(0.01, length - 2 * radius), 5, 10]} /><meshStandardMaterial color={color} roughness={0.68} /></mesh>;
}

function HandModel({ wrist, fingerMcp, fingerIf, thumb, selectedFinger, onSelectFinger, onChangeFingerMcp, onFingerDrag }) {
  const dragStart = useRef(null);
  const fingers = [
    { id: "index", x: -0.78, spread: 0.12, lengths: [0.7, 0.48, 0.39] },
    { id: "middle", x: -0.26, spread: 0.04, lengths: [0.83, 0.58, 0.45] },
    { id: "ring", x: 0.28, spread: -0.035, lengths: [0.92, 0.63, 0.47] },
    { id: "little", x: 0.8, spread: -0.11, lengths: [0.75, 0.5, 0.4] },
  ];
  const thumbPositions = { active: [-0.95, 0.05, 0.1], neutral: [-0.83, -0.15, 0.03], adducted: [-0.65, -0.2, 0] };
  const thumbAngle = { active: -1.05, neutral: -0.72, adducted: -0.38 };
  return (
    <group rotation={[0, 0, -THREE.MathUtils.degToRad(wrist - 25)]} position={[0, -0.43, 0]}>
      <RoundedBox args={[1.7, 0.96, 0.3]} radius={0.2} smoothness={5} position={[0, -0.05, -0.14]} castShadow><meshStandardMaterial color="#cfae88" roughness={0.7} /></RoundedBox>
      <Bone length={0.78} radius={0.14} color="#c7a783" position={[0, -0.78, 0]} />
      {fingers.map((finger, index) => (
        <group
          key={finger.id}
          position={[finger.x, 0.23, 0]}
          onClick={(event) => { event.stopPropagation(); onSelectFinger(finger.id); }}
          onPointerDown={(event) => {
            event.stopPropagation();
            onSelectFinger(finger.id);
            dragStart.current = { id: finger.id, y: event.clientY, angle: fingerMcp[finger.id] };
            onFingerDrag(true);
            event.target.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!dragStart.current || dragStart.current.id !== finger.id || event.buttons !== 1) return;
            event.stopPropagation();
            const angle = THREE.MathUtils.clamp(dragStart.current.angle + (dragStart.current.y - event.clientY) * 1.4, 0, 100);
            onChangeFingerMcp(finger.id, Math.round(angle));
          }}
          onPointerUp={(event) => {
            if (event.target.hasPointerCapture(event.pointerId)) event.target.releasePointerCapture(event.pointerId);
            dragStart.current = null;
            onFingerDrag(false);
          }}
          onPointerOver={() => { document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { document.body.style.cursor = "auto"; }}
        >
          <Bone length={0.42} radius={0.085} position={[0, 0.21, 0]} />
          <group rotation={[0, 0, finger.spread]}>
            <mesh position={[0, 0, 0]}><sphereGeometry args={[0.105, 14, 14]} /><meshStandardMaterial color={selectedFinger === finger.id ? "#7f9f84" : "#c8aa89"} /></mesh>
            <group rotation={[THREE.MathUtils.degToRad(fingerMcp[finger.id]), 0, 0]}>
              <Bone length={finger.lengths[0]} position={[0, finger.lengths[0] / 2, 0]} />
              <mesh position={[0, finger.lengths[0], 0]}><sphereGeometry args={[0.09, 14, 14]} /><meshStandardMaterial color={selectedFinger === finger.id ? "#7f9f84" : "#c8aa89"} /></mesh>
              <group position={[0, finger.lengths[0], 0]} rotation={[THREE.MathUtils.degToRad(fingerIf[finger.id]), 0, 0]}>
                <Bone length={finger.lengths[1]} position={[0, finger.lengths[1] / 2, 0]} />
                <mesh position={[0, finger.lengths[1], 0]}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={selectedFinger === finger.id ? "#7f9f84" : "#c8aa89"} /></mesh>
                <group position={[0, finger.lengths[1], 0]} rotation={[THREE.MathUtils.degToRad(fingerIf[finger.id] * 0.65), 0, 0]}>
                  <Bone length={finger.lengths[2]} radius={0.06} position={[0, finger.lengths[2] / 2, 0]} />
                </group>
              </group>
            </group>
          </group>
        </group>
      ))}
      <group position={thumbPositions[thumb]} rotation={[0, 0, thumbAngle[thumb]]}>
        <Bone length={0.62} radius={0.1} position={[0, 0.28, 0]} />
        <mesh position={[0, 0.6, 0]}><sphereGeometry args={[0.095, 14, 14]} /><meshStandardMaterial color="#c8aa89" /></mesh>
        <Bone length={0.48} radius={0.08} position={[0, 0.82, 0]} />
      </group>
      <mesh position={[-0.42, 0.43, 0.2]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color="#c77a60" /></mesh>
      <mesh position={[0.52, -0.34, 0.2]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color="#c77a60" /></mesh>
      <mesh position={[-0.84, 0.13, 0.2]}><sphereGeometry args={[0.045, 12, 12]} /><meshStandardMaterial color="#628e79" /></mesh>
    </group>
  );
}

export default function HandScene({ wrist, fingerMcp, fingerIf, thumb, selectedFinger, onSelectFinger, onChangeFingerMcp }) {
  const [draggingFinger, setDraggingFinger] = React.useState(false);
  return (
    <Canvas camera={{ position: [0, 0.3, 5.4], fov: 40 }} shadows dpr={[1, 1.5]}>
      <color attach="background" args={["#eff3e9"]} />
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 5, 6]} intensity={2.2} castShadow />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} color="#c2d7cd" />
      <HandModel wrist={wrist} fingerMcp={fingerMcp} fingerIf={fingerIf} thumb={thumb} selectedFinger={selectedFinger} onSelectFinger={onSelectFinger} onChangeFingerMcp={onChangeFingerMcp} onFingerDrag={setDraggingFinger} />
      <OrbitControls enabled={!draggingFinger} enablePan={false} minDistance={3.5} maxDistance={8} />
    </Canvas>
  );
}
