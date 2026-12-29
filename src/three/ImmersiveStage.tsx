import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

type Key = { at: number; pos: [number, number, number]; look: [number, number, number] };

// The camera travels around the vehicle as the visitor scrolls.
const DESKTOP_KEYS: Key[] = [
  { at: 0.0, pos: [3.6, 0.9, 6.0], look: [-1.5, 0.25, 0] },
  { at: 0.28, pos: [-4.2, 1.25, 3.4], look: [0, -0.18, 0] },
  { at: 0.58, pos: [-2.8, 1.75, -4.3], look: [0, -0.18, 0] },
  { at: 0.82, pos: [2.7, 0.8, 4.0], look: [0, -0.7, 0] },
  { at: 1.0, pos: [1.0, 1.35, 6.4], look: [0, -0.9, 0] },
];

// Vertical screens: the camera stays further back so the SUV fills the width.
const MOBILE_KEYS: Key[] = [
  { at: 0.0, pos: [5.9, 1.65, 7.5], look: [0, 1.25, 0] },
  { at: 0.28, pos: [-7.4, 2.2, 5.4], look: [0, -0.9, 0] },
  { at: 0.58, pos: [-5.0, 3.2, -7.4], look: [0, -0.8, 0] },
  { at: 0.82, pos: [5.4, 1.6, 6.8], look: [0, 1.1, 0] },
  { at: 1.0, pos: [1.2, 2.2, 10.6], look: [0, 0.6, 0] },
];

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function sample(keys: Key[], p: number) {
  const clamped = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < keys.length - 2 && clamped > keys[i + 1].at) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (clamped - a.at) / (b.at - a.at))));
  return {
    pos: new THREE.Vector3(
      a.pos[0] + (b.pos[0] - a.pos[0]) * t,
      a.pos[1] + (b.pos[1] - a.pos[1]) * t,
      a.pos[2] + (b.pos[2] - a.pos[2]) * t,
    ),
    look: new THREE.Vector3(
      a.look[0] + (b.look[0] - a.look[0]) * t,
      a.look[1] + (b.look[1] - a.look[1]) * t,
      a.look[2] + (b.look[2] - a.look[2]) * t,
    ),
  };
}

function Car() {
  const { scene } = useGLTF("/models/compact-suv.glb");
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = maxDim > 0 ? 3.0 / maxDim : 1;
    scene.scale.setScalar(scale);
    scene.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m) {
          m.envMapIntensity = 1.8;
          m.roughness = Math.min(m.roughness ?? 0.4, 0.3);
        }
      }
    });
  }, [scene]);

  return (
    <group ref={ref} rotation={[0, -0.65, 0]}>
      <primitive object={scene} />
    </group>
  );
}

function CameraRig({ progress }: { progress: React.MutableRefObject<number> }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, 0, 0));

  // Narrow or portrait screens (phones, tablets held vertically) use the vertical composition.
  const vertical = size.width < 768 || size.width / size.height < 1.05;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = vertical ? 40 : 34;
    cam.updateProjectionMatrix();
  }, [camera, vertical]);

  useFrame((_, delta) => {
    const keys = vertical ? MOBILE_KEYS : DESKTOP_KEYS;
    const { pos, look: target } = sample(keys, progress.current);
    const k = 1 - Math.pow(0.002, Math.min(delta, 0.06));
    camera.position.lerp(pos, k);
    look.current.lerp(target, k);
    camera.lookAt(look.current);
  });

  return null;
}

export default function ImmersiveStage({ progress }: { progress: React.MutableRefObject<number> }) {
  const hasWebGL = (() => {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  })();

  if (!hasWebGL) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <img
          src="/images/hero-rav4.jpg"
          alt="Toyota RAV4 — showroom Auto Brazza"
          className="w-full h-full object-cover opacity-70"
        />
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [3.5, 0.72, 4.3], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1.9} />
      <directionalLight position={[-7, 4, -5]} intensity={1.2} color="#8FB6E8" />
      <directionalLight position={[0, 2, -8]} intensity={0.8} color="#F4D9B0" />
      <Car />
      <ContactShadows position={[0, -0.68, 0]} opacity={0.55} scale={9} blur={2.6} far={2.4} color="#020A14" />
      <Environment preset="studio" />
      <CameraRig progress={progress} />
    </Canvas>
  );
}
