import React, { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Mesh } from "three";
import { OrbitControls } from "@react-three/drei";

type VoiceSphereProps = {
  analyser: AnalyserNode | null;
  size?: number;
};

function SphereMesh({ analyser }: { analyser: AnalyserNode | null }) {
  const meshRef = useRef<Mesh | null>(null);
  const freqData = useRef<Uint8Array | null>(null);
  const smoothing = useRef(0);

  useEffect(() => {
    if (!analyser) return;
    freqData.current = new Uint8Array(analyser.frequencyBinCount);
  }, [analyser]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const analyserNode = analyser;
    if (!mesh || !analyserNode || !freqData.current) return;

    analyserNode.getByteFrequencyData(freqData.current);
    // compute average volume
    let sum = 0;
    for (let i = 0; i < freqData.current.length; i++) {
      sum += freqData.current[i];
    }
    const avg = sum / freqData.current.length / 255; // 0..1
    // smoothing
    smoothing.current = smoothing.current * 0.9 + avg * 0.1;

    // apply transforms
    const scale = 0.8 + smoothing.current * 1.8;
    mesh.scale.setScalar(scale);

    mesh.rotation.x += delta * (0.2 + smoothing.current * 2.0);
    mesh.rotation.y += delta * (0.15 + smoothing.current * 1.6);

    // color change: map avg to hue
    const hue = Math.floor(200 - smoothing.current * 180); // blue -> red
    // convert H to hex quickly (approx)
    const color = `hsl(${hue}deg ${Math.min(100, 30 + smoothing.current * 70)}% ${50 - smoothing.current * 20}%)`;
    (mesh.material as any).color.setStyle?.(color) ?? ((mesh.material as any).color.set(color));
  });

  return (
    <mesh ref={meshRef}>
      <icosahedronGeometry args={[1, 64]} />
      <meshStandardMaterial roughness={0.3} metalness={0.6} />
    </mesh>
  );
}

export default function VoiceSphere({ analyser, size = 400 }: VoiceSphereProps) {
  return (
    <div style={{ width: "100%", height: size }}>
      <Canvas camera={{ position: [0, 0, 4] }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <Suspense fallback={null}>
          <SphereMesh analyser={analyser} />
        </Suspense>
        <OrbitControls enableZoom={false} autoRotate />
      </Canvas>
    </div>
  );
}

function Suspense({ children, fallback }: any) {
  return <>{children}</>;
}