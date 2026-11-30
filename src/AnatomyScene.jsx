import React from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

const PALETTE = {
  bone: "#e7d4b0",
  boneLight: "#f0e2c6",
  joint: "#d8c29e",
  skin: "#e2bfa5",
  tendon: "#6f9e96",
  nerve: "#a9a866",
  ligament: "#91b1a3",
  inflammation: "#cb8268",
  selected: "#c8745a",
};

function BoneSegment({ start, end, radius = 0.075, color = PALETTE.bone }) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const rotation = new THREE.Euler(0, 0, Math.atan2(direction.y, direction.x) - Math.PI / 2);
  const center = a.add(b).multiplyScalar(0.5);
  return (
    <mesh position={center.toArray()} rotation={rotation} castShadow>
      <capsuleGeometry args={[radius, Math.max(0.02, length - 2 * radius), 7, 12]} />
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
  );
}

function Joint({ position, radius = 0.105, color = PALETTE.joint }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 20, 20]} />
      <meshStandardMaterial color={color} roughness={0.72} />
    </mesh>
  );
}

function Tendon({ points, color = PALETTE.tendon, radius = 0.023, opacity = 1 }) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return (
    <mesh>
      <tubeGeometry args={[curve, 32, radius, 8, false]} />
      <meshStandardMaterial color={color} roughness={0.5} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

function Hotspot({ label, number, position, selected, warning = false, onSelect }) {
  const color = selected ? PALETTE.selected : warning ? "#d29a3d" : "#6f9580";
  return (
    <group position={position}>
      <mesh onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "grab"; }}>
        <sphereGeometry args={[0.115, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <Html center position={[0, 0, 0.04]} style={{ pointerEvents: "auto" }}>
        <button className={`anatomy-hotspot ${selected ? "active" : warning ? "warning" : ""}`} title={label} aria-label={`Seleccionar ${label}${warning ? ", postura fuera de rango" : ""}`} onClick={onSelect}>{warning ? "!" : number}</button>
      </Html>
    </group>
  );
}

function PalmAndForearm() {
  return (
    <>
      <RoundedBox args={[1.6, 0.66, 0.24]} radius={0.24} smoothness={5} position={[-1.28, 0, -0.18]}>
        <meshStandardMaterial color={PALETTE.skin} roughness={0.94} transparent opacity={0.68} />
      </RoundedBox>
      <RoundedBox args={[1.34, 1.12, 0.3]} radius={0.28} smoothness={6} position={[0.33, 0, -0.18]}>
        <meshStandardMaterial color={PALETTE.skin} roughness={0.94} transparent opacity={0.48} />
      </RoundedBox>
    </>
  );
}

function SkeletalHand() {
  const rows = [-0.39, -0.13, 0.13, 0.39];
  const fingerLengths = [[0.56, 0.39, 0.3], [0.67, 0.47, 0.34], [0.64, 0.44, 0.33], [0.48, 0.34, 0.27]];
  return (
    <>
      <BoneSegment start={[-1.95, 0.12, 0]} end={[-0.34, 0.12, 0]} radius={0.13} color={PALETTE.boneLight} />
      <BoneSegment start={[-1.95, -0.14, 0]} end={[-0.35, -0.14, 0]} radius={0.13} color={PALETTE.bone} />
      <Joint position={[-0.38, 0.12, 0]} radius={0.17} />
      <Joint position={[-0.38, -0.14, 0]} radius={0.17} />
      {rows.map((row, index) => {
        const [meta, proximal, distal] = fingerLengths[index];
        const joints = [
          [0.13, row, 0.01],
          [0.13 + meta, row, 0.01],
          [0.13 + meta + proximal, row, 0.01],
          [0.13 + meta + proximal + distal, row, 0.01],
        ];
        return (
          <group key={row}>
            <BoneSegment start={[-0.32, row * 0.72, 0]} end={joints[0]} radius={0.075} />
            <BoneSegment start={joints[0]} end={joints[1]} radius={0.066} color={PALETTE.boneLight} />
            <BoneSegment start={joints[1]} end={joints[2]} radius={0.057} />
            <BoneSegment start={joints[2]} end={joints[3]} radius={0.046} color={PALETTE.boneLight} />
            {joints.slice(0, 3).map((position, jointIndex) => <Joint key={jointIndex} position={position} radius={jointIndex === 0 ? 0.095 : 0.075} />)}
          </group>
        );
      })}
      <BoneSegment start={[-0.22, 0.36, 0.015]} end={[0.36, 0.73, 0.015]} radius={0.09} color={PALETTE.boneLight} />
      <Joint position={[0.36, 0.73, 0.015]} radius={0.11} />
      <BoneSegment start={[0.36, 0.73, 0.015]} end={[0.82, 1.04, 0.015]} radius={0.075} />
      <Joint position={[0.82, 1.04, 0.015]} radius={0.09} />
      <BoneSegment start={[0.82, 1.04, 0.015]} end={[1.32, 1.3, 0.015]} radius={0.06} color={PALETTE.boneLight} />
    </>
  );
}

function DeQuervainStructures({ selected, onSelect }) {
  const tendonSelected = selected === "tendons";
  const compartmentSelected = selected === "compartment";
  const nerveSelected = selected === "nerve";
  const styloidSelected = selected === "styloid";
  return (
    <>
      <Tendon color={tendonSelected ? PALETTE.selected : PALETTE.tendon} radius={0.038} points={[[-1.7, 0.28, 0.14], [-1.0, 0.3, 0.15], [-0.45, 0.43, 0.15], [0.02, 0.68, 0.15], [0.57, 0.96, 0.15], [1.26, 1.27, 0.15]]} />
      <Tendon color={tendonSelected ? PALETTE.selected : "#87afa1"} radius={0.031} points={[[-1.68, 0.39, 0.16], [-1.0, 0.41, 0.16], [-0.42, 0.54, 0.16], [0.08, 0.78, 0.16], [0.62, 1.07, 0.16], [1.29, 1.34, 0.16]]} />
      <Tendon color={PALETTE.ligament} radius={0.055} points={[[-0.67, 0.2, 0.17], [-0.38, 0.38, 0.18], [-0.17, 0.68, 0.18], [0.11, 0.8, 0.18]]} />
      <mesh position={[-0.4, 0.46, 0.2]} rotation={[0, 0, -0.3]}>
        <torusGeometry args={[0.2, 0.045, 10, 36, Math.PI]} />
        <meshStandardMaterial color={compartmentSelected ? PALETTE.selected : PALETTE.inflammation} transparent opacity={compartmentSelected ? 0.9 : 0.55} />
      </mesh>
      <Tendon color={nerveSelected ? PALETTE.selected : PALETTE.nerve} radius={0.022} points={[[-0.95, 0.86, 0.22], [-0.75, 0.72, 0.23], [-0.64, 0.52, 0.23], [-0.6, 0.33, 0.23]]} />
      <Joint position={[-0.39, 0.38, 0.2]} radius={0.065} color={styloidSelected ? PALETTE.selected : PALETTE.inflammation} />
      <Hotspot number="1" label="1.er compartimento" position={[-0.55, 0.52, 0.25]} selected={selected === "compartment"} onSelect={() => onSelect("compartment")} />
      <Hotspot number="2" label="APL + EPB" position={[0.12, 0.8, 0.25]} selected={selected === "tendons"} onSelect={() => onSelect("tendons")} />
      <Hotspot number="3" label="Estiloides radial" position={[-0.56, 0.25, 0.25]} selected={selected === "styloid"} onSelect={() => onSelect("styloid")} />
      <Hotspot number="4" label="Rama radial superficial" position={[-0.82, 0.75, 0.24]} selected={selected === "nerve"} onSelect={() => onSelect("nerve")} />
    </>
  );
}

function CarpalTunnelStructures({ selected, onSelect }) {
  const flexorPaths = [-0.31, -0.23, -0.15, -0.07, 0.02, 0.1, 0.18, 0.26, 0.34];
  const tunnelSelected = selected === "tunnel";
  const retinaculumSelected = selected === "retinaculum";
  const medianSelected = selected === "median";
  const sensorySelected = selected === "sensory";
  const attachmentColor = retinaculumSelected ? PALETTE.selected : "#d5c2a2";
  return (
    <>
      {flexorPaths.map((y, index) => (
        <Tendon key={index} color={tunnelSelected ? PALETTE.selected : PALETTE.tendon} radius={index === 0 ? 0.027 : 0.021} opacity={0.92}
          points={[[-2.0, y * 0.72, 0.12], [-1.3, y, 0.14], [-0.5, y * 1.2, 0.17], [0.03, y * 1.25, 0.18], [0.55, y, 0.16], [1.18, y * 1.07, 0.14], [2.05, y * 1.12, 0.12]]} />
      ))}
      <Tendon color={medianSelected ? PALETTE.selected : PALETTE.nerve} radius={0.04}
        points={[[-1.95, 0.02, 0.21], [-1.25, 0.02, 0.22], [-0.55, 0.015, 0.24], [0.05, 0.01, 0.26], [0.6, 0.02, 0.22], [1.22, 0.02, 0.19]]} />
      <Tendon color={retinaculumSelected || tunnelSelected ? PALETTE.selected : "#d0c3a9"} radius={0.075}
        points={[[-0.28, -0.46, 0.18], [-0.28, -0.3, 0.26], [-0.28, 0, 0.3], [-0.28, 0.3, 0.26], [-0.28, 0.46, 0.18]]} />
      {tunnelSelected && <mesh position={[-0.28, 0, 0.13]}>
        <torusGeometry args={[0.34, 0.035, 10, 40]} />
        <meshBasicMaterial color={PALETTE.selected} transparent opacity={0.85} />
      </mesh>}
      {sensorySelected && <RoundedBox args={[0.85, 0.7, 0.025]} radius={0.2} smoothness={5} position={[0.38, 0.08, 0.08]}>
        <meshBasicMaterial color={PALETTE.selected} transparent opacity={0.42} depthWrite={false} />
      </RoundedBox>}
      <Joint position={[-0.39, 0.42, 0.05]} radius={0.12} color={attachmentColor} />
      <Joint position={[-0.37, -0.41, 0.05]} radius={0.12} color={attachmentColor} />
      <Joint position={[-0.04, 0.42, 0.05]} radius={0.12} color={attachmentColor} />
      <Joint position={[-0.04, -0.41, 0.05]} radius={0.12} color={attachmentColor} />
      <Tendon color={medianSelected ? PALETTE.selected : "#80a89a"} radius={0.085} points={[[-0.63, 0, 0.2], [-0.36, 0, 0.21], [-0.12, 0, 0.2]]} />
      <Hotspot number="1" label="Retináculo flexor" position={[-0.26, 0.48, 0.3]} selected={selected === "retinaculum"} onSelect={() => onSelect("retinaculum")} />
      <Hotspot number="2" label="Nervio mediano" position={[-0.02, 0.02, 0.31]} selected={selected === "median"} onSelect={() => onSelect("median")} />
      <Hotspot number="3" label="Túnel carpiano" position={[-0.54, -0.06, 0.27]} selected={selected === "tunnel"} onSelect={() => onSelect("tunnel")} />
      <Hotspot number="4" label="Territorio mediano" position={[1.22, -0.03, 0.24]} selected={selected === "sensory"} onSelect={() => onSelect("sensory")} />
    </>
  );
}

function PositionStructures({ selected, onSelect, assessment }) {
  const hasFinding = (prefix) => assessment.findings.some((finding) => finding.key.startsWith(prefix));
  const wristWarning = hasFinding("wrist");
  const mcpWarning = hasFinding("mcp-");
  const ifWarning = hasFinding("if-");
  const thumbWarning = hasFinding("thumb");
  return (
    <>
      {[-0.39, -0.13, 0.13, 0.39].map((row, index) => {
        const x = [0.13, 0.8, 0.77, 0.61][index];
        return (
          <group key={row}>
            <Tendon color={selected === "mcp" ? PALETTE.selected : mcpWarning ? "#d29a3d" : PALETTE.ligament} radius={0.025} points={[[0.07, row - 0.09, 0.2], [0.13, row, 0.23], [0.2, row + 0.09, 0.2]]} />
            <Tendon color={selected === "if" ? PALETTE.selected : ifWarning ? "#d29a3d" : PALETTE.ligament} radius={0.027} points={[[x - 0.11, row - 0.075, 0.19], [x, row, 0.23], [x + 0.11, row + 0.075, 0.19]]} />
          </group>
        );
      })}
      <Tendon color={selected === "wrist" ? PALETTE.selected : wristWarning ? "#d29a3d" : PALETTE.ligament} radius={0.035}
        points={[[-0.62, 0.33, 0.24], [-0.38, 0.28, 0.27], [-0.12, 0.31, 0.24]]} />
      <Tendon color={selected === "thumb" ? PALETTE.selected : thumbWarning ? "#d29a3d" : PALETTE.ligament} radius={0.04}
        points={[[-0.23, 0.37, 0.23], [-0.08, 0.52, 0.25], [0.11, 0.57, 0.23]]} />
      <Hotspot number="1" label="Articulación radiocarpiana" position={[-0.43, 0.31, 0.34]} selected={selected === "wrist"} warning={wristWarning} onSelect={() => onSelect("wrist")} />
      <Hotspot number="2" label="Articulaciones MCF y ligamentos colaterales" position={[0.14, 0.2, 0.34]} selected={selected === "mcp"} warning={mcpWarning} onSelect={() => onSelect("mcp")} />
      <Hotspot number="3" label="IFP: placa volar y ligamentos rienda" position={[0.84, 0.14, 0.3]} selected={selected === "if"} warning={ifWarning} onSelect={() => onSelect("if")} />
      <Hotspot number="4" label="Primer espacio interdigital" position={[-0.02, 0.58, 0.31]} selected={selected === "thumb"} warning={thumbWarning} onSelect={() => onSelect("thumb")} />
    </>
  );
}

function AnatomyModel({ type, selected, onSelect, assessment }) {
  return (
    <group rotation={[0.03, 0, -0.03]}>
      <PalmAndForearm />
      <SkeletalHand />
      {type === "position"
        ? <PositionStructures selected={selected} onSelect={onSelect} assessment={assessment} />
        : type === "carpal"
          ? <CarpalTunnelStructures selected={selected} onSelect={onSelect} />
          : <DeQuervainStructures selected={selected} onSelect={onSelect} />}
    </group>
  );
}

export default function AnatomyScene({ type, selected, onSelect, assessment }) {
  return (
    <Canvas camera={{ position: [0, 0.12, 6.8], fov: 36 }} shadows dpr={[1, 1.5]}>
      <color attach="background" args={["#eff3e9"]} />
      <ambientLight intensity={1.7} />
      <directionalLight position={[2, 4, 5]} intensity={2} castShadow />
      <directionalLight position={[-3, -2, 3]} intensity={0.7} color="#d8c8ae" />
      <AnatomyModel type={type} selected={selected} onSelect={onSelect} assessment={assessment} />
      <OrbitControls enablePan={false} minDistance={4.5} maxDistance={9} minPolarAngle={0.3} maxPolarAngle={2.2} />
    </Canvas>
  );
}
