import { useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { configureRenderer, ESCENA_FONDO } from './SceneManager';

function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const entorno = new RoomEnvironment();
    const textura = pmrem.fromScene(entorno, 0.04).texture;
    scene.environment = textura;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();
    entorno.traverse?.((objeto) => {
      objeto.geometry?.dispose?.();
      const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
      materiales.forEach((material) => material?.dispose?.());
    });
    return () => {
      scene.environment = null;
      textura.dispose();
    };
  }, [gl, scene]);

  return null;
}

export function SceneCanvas({
  children,
  cameraPosition = [3.5, 2.1, 4.3],
  controlsRef,
  onCreated,
  onControlsStart
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: cameraPosition, fov: 42, near: 0.1, far: 80 }}
      gl={{
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      }}
      onCreated={({ gl }) => {
        configureRenderer(gl);
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        onCreated?.(gl);
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={[ESCENA_FONDO]} />
      <fog attach="fog" args={[ESCENA_FONDO, 10, 22]} />

      <StudioEnvironment />

      <ambientLight intensity={0.16} />
      <hemisphereLight intensity={0.3} color="#cfe4ff" groundColor="#1a120c" />
      <directionalLight
        castShadow
        position={[5, 7, 4]}
        intensity={2.2}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
      >
        <orthographicCamera attach="shadow-camera" args={[-6, 6, 6, -6, 0.1, 30]} />
      </directionalLight>
      <directionalLight position={[-6, 3.2, 2]} intensity={0.55} color="#9ec5ff" />
      <directionalLight position={[0, 4.5, -6]} intensity={1.35} color="#ffb27a" />

      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[4.6, 64]} />
        <meshStandardMaterial color="#0a1118" roughness={0.72} metalness={0.25} />
      </mesh>
      <gridHelper args={[22, 22, '#1d2c3b', '#0c151d']} position={[0, -0.015, 0]} />
      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.62}
        scale={11}
        blur={2.4}
        far={4.5}
        color="#000000"
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={2.4}
        maxDistance={9}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI / 2.04}
        target={[0, 0.9, 0]}
        onStart={onControlsStart}
      />

      {children}
    </Canvas>
  );
}
