import { useRef, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Environment, ContactShadows } from "@react-three/drei";
import { Group, Vector3, MathUtils } from "three";
import * as THREE from "three";

// Keyframes for camera driven by scroll progress (0..1)
const KF = [
  { at: 0.0, cam: [0, 1.3, 6.0], look: [0, 0.3, 0], carY: -0.3 },
  { at: 0.2, cam: [-2.6, 0.9, 3.6], look: [0, 0.35, 0], carY: 0.0 },
  { at: 0.45, cam: [0, 1.6, 7.2], look: [0, 0.2, 0], carY: 0.6 },
  { at: 0.7, cam: [2.4, 1.0, 4.0], look: [0, 0.3, 0], carY: 1.2 },
  { at: 1.0, cam: [0, 1.4, 6.2], look: [0, 0.3, 0], carY: 1.8 },
];

function lerpKF(t: number) {
  // find segment
  let i = 0;
  while (i < KF.length - 2 && t > KF[i + 1].at) i++;
  const a = KF[i];
  const b = KF[Math.min(i + 1, KF.length - 1)];
  const span = b.at - a.at || 1;
  const u = MathUtils.clamp((t - a.at) / span, 0, 1);
  const su = u * u * (3 - 2 * u); // smoothstep
  const cam = a.cam.map((v, j) => v + (b.cam[j] - v) * su) as number[];
  const look = a.look.map((v, j) => v + (b.look[j] - v) * su) as number[];
  const carY = a.carY + (b.carY - a.carY) * su;
  return { cam, look, carY };
}

function Car({ progress }: { progress: number }) {
  const { scene } = useGLTF("/models/compact-suv.glb");
  const ref = useRef<Group>(null);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const check = () => setMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = maxDim > 0 ? 2.2 / maxDim : 1;
    scene.scale.setScalar(scale);
    scene.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m) {
          m.envMapIntensity = 2.0;
          m.roughness = Math.min(m.roughness ?? 0.4, 0.35);
        }
      }
    });
  }, [scene]);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    ref.current.rotation.y = t * 0.12 + progress * 0.6;
    ref.current.position.y = Math.sin(t * 0.5) * 0.02;
  });

  return (
    <group position={[mobile ? 0 : 1.1, 0, 0]}>
      <primitive ref={ref} object={scene} />
    </group>
  );
}

function Scene({ progress }: { progress: number }) {
  const lookTarget = useRef(new Vector3());
  const desiredCam = useRef(new Vector3());
  const desiredLook = useRef(new Vector3());

  useFrame((state) => {
    const { cam, look } = lerpKF(progress);
    desiredCam.current.set(cam[0], cam[1], cam[2]);
    desiredLook.current.set(look[0], look[1], look[2]);
    state.camera.position.lerp(desiredCam.current, 0.06);
    lookTarget.current.lerp(desiredLook.current, 0.06);
    state.camera.lookAt(lookTarget.current);
  });

  return (
    <>
      <color attach="background" args={["#F4F1EA"]} />
      <fog attach="fog" args={["#F4F1EA", 8, 18]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 8, 4]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 4, -3]} intensity={0.5} color="#b8d4ff" />

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#F0F2F5" roughness={0.6} metalness={0.05} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 2, -8]} receiveShadow>
        <planeGeometry args={[40, 6]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>

      <Car progress={progress} />
      <ContactShadows position={[0, -0.85, 0]} opacity={0.35} scale={9} blur={2.6} far={2} />
      <Environment preset="city" />
    </>
  );
}

export default function PavilionScene({ progress }: { progress: number }) {
  const [reduced, setReduced] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    const check = () => setMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => {
      mq.removeEventListener("change", handler);
      window.removeEventListener("resize", check);
    };
  }, []);

  if (reduced) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <img src="/images/hero-rav4.jpg" alt="Véhicule" className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <Canvas
      dpr={mobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 1.3, 6], fov: 35 }}
      gl={{ antialias: !mobile }}
      style={{ width: "100%", height: "100%" }}
    >
      <Scene progress={progress} />
    </Canvas>
  );
}