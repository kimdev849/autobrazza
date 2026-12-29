import { useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF, Environment, ContactShadows, OrbitControls } from "@react-three/drei";
import { Group, Box3, Vector3 } from "three";
import * as THREE from "three";

function Car() {
  const { scene } = useGLTF("/models/compact-suv.glb");
  const ref = useRef<Group>(null);

  useEffect(() => {
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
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

export default function ShowroomScene() {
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
      <div className="w-full h-full flex items-center justify-center text-center px-6 text-sm text-white/70">
        La 3D n'est pas disponible sur cet appareil. Retrouvez les véhicules en photos dans le catalogue.
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.9, 3.9], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
      style={{ width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 7, 5]} intensity={1.7} />
      <directionalLight position={[-6, 3, -4]} intensity={1.0} color="#7FB2FF" />
      <Car />
      <ContactShadows position={[0, -0.68, 0]} opacity={0.55} scale={7} blur={2.4} far={2.2} />
      <Environment preset="studio" />
      <OrbitControls
        enablePan={false}
        target={[0, 0, 0]}
        minDistance={2.8}
        maxDistance={6.5}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.08}
        autoRotate
        autoRotateSpeed={0.8}
      />
    </Canvas>
  );
}
