/* eslint-disable react-hooks/immutability -- three.js objects are meant to be changed in place, frame by frame */
"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, Html, useProgress } from "@react-three/drei";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";

/* -------------------- LOADING SCREEN -------------------- */
function BoatHeroLoader() {
  const { progress } = useProgress(); // real loading progress (0 → 100)

  return (
    <Html center>
      <div className="flex flex-col items-center w-40">
        <p className="text-sm font-medium mb-2 text-[#062805]">
          Loading {Math.floor(progress)}%
        </p>

        <div className="w-full h-2 bg-white/50 rounded-full overflow-hidden backdrop-blur-lg border border-white/30">
          <div
            className="h-full bg-[#062805] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </Html>
  );
}

/* -------------------- COLOR LERP -------------------- */
function lerpColor(a, b, t) {
  const c1 = new THREE.Color(a);
  const c2 = new THREE.Color(b);
  return c1.lerp(c2, t);
}

/* -------------------- WATER -------------------- */
function RealisticWater({ boat, progress }) {
  const waterRef = useRef();
  const { scene } = useThree();

  useEffect(() => {
    const geo = new THREE.PlaneGeometry(6000, 6000);

    const waterNormals = new THREE.TextureLoader().load(
      "/3d/waternormals.webp",
      (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
      }
    );

    const water = new Water(geo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals,
      sunDirection: new THREE.Vector3(0.7, 0.7, 0.5),
      sunColor: 0xfff8e8,
      waterColor: 0x5e8ea4,
      distortionScale: 2.8,
      fog: true,
      alpha: 0.96,
    });

    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.35;

    water.material.uniforms.boatPosition = { value: new THREE.Vector2(0, 0) };
    water.material.uniforms.rippleStrength = { value: 0.15 };

    water.material.onBeforeCompile = (shader) => {
      shader.uniforms.boatPosition = water.material.uniforms.boatPosition;
      shader.uniforms.rippleStrength = water.material.uniforms.rippleStrength;

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
          #include <normal_fragment_maps>

          vec2 boatDist = vUv * 6000.0 - boatPosition;
          float dist = length(boatDist);
          float ripple = sin(dist * 0.5 - time * 2.0) * exp(-dist * 0.08) * rippleStrength;
          normal.xy += ripple * 0.3;
        `
      );
    };

    waterRef.current = water;
    scene.add(water);

    return () => {
      scene.remove(water);
      geo.dispose();
      water.material.dispose();
    };
  }, [scene]);

  useFrame(() => {
    if (!waterRef.current) return;

    const water = waterRef.current;
    water.material.uniforms.time.value += 0.008;

    const { x, z, velocity } = boat.current;
    water.material.uniforms.boatPosition.value.set(x, z);
    water.material.uniforms.rippleStrength.value = 0.15 + velocity * 0.1;

    const morning = new THREE.Color(0x5e8ea4);
    const evening = new THREE.Color(0x3d5a6b);
    water.material.uniforms.waterColor.value = lerpColor(
      morning,
      evening,
      progress.current
    );
  });

  return null;
}

/* -------------------- BOAT -------------------- */
function BoatModel({ boat, progress }) {
  const { scene } = useGLTF("/3d/boat.glb", "/3d/draco/");
  const boatRef = useRef();
  const groupRef = useRef();

  useEffect(() => {
    scene.scale.set(0.6, 0.6, 0.6);
    scene.rotation.y = Math.PI / 2;
  }, [scene]);

  useFrame((state) => {
    if (!boatRef.current || !groupRef.current) return;

    const t = state.clock.getElapsedTime();

    boatRef.current.position.y =
      Math.sin(t * 1.5) * 0.09 + Math.cos(t * 0.8) * 0.05 - 0.12;
    boatRef.current.rotation.z = Math.sin(t * 1.2) * 0.03;
    boatRef.current.rotation.x = Math.cos(t * 1.3) * 0.025;

    const x = progress.current * 3.5;
    const z = progress.current * -12;

    groupRef.current.position.x = x;
    groupRef.current.position.z = z;

    boat.current = { x, z, velocity: Math.hypot(x - boat.current.x, z - boat.current.z) };
  });

  return (
    <group ref={groupRef} position={[0, -0.95, 0]}>
      <primitive ref={boatRef} object={scene} />
    </group>
  );
}

/* -------------------- CAMERA RIG -------------------- */
function CameraRig({ progress }) {
  useFrame((state) => {
    const scrollProgress = progress.current;
    const rotationProgress = Math.min(scrollProgress / 0.28, 1);
    const zoomProgress = Math.max(0, (scrollProgress - 0.28) / 0.72);
    const cameraProgress = Math.max(0, (rotationProgress - 0.15) / 0.85);

    let radius = 12 - cameraProgress * 6;
    const height = 1.2 + cameraProgress * 2.5;

    const startAngle = Math.PI * 0.5;

    let angle;
    if (scrollProgress <= 0.28) {
      angle = startAngle + cameraProgress * Math.PI * 0.75;
    } else {
      angle = startAngle + Math.PI * 0.75;
      radius = 6 + zoomProgress * 18;
    }

    state.camera.position.x = Math.sin(angle) * radius;
    state.camera.position.y = height;
    state.camera.position.z = Math.cos(angle) * radius;

    const boatX = scrollProgress * 3.5;
    const boatZ = scrollProgress * -12;

    state.camera.lookAt(boatX, -0.7, boatZ);
  });

  return null;
}

/* -------------------- LIGHTING -------------------- */
function DynamicLighting({ progress }) {
  const main = useRef();

  useFrame(() => {
    const t = progress.current;
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    if (main.current) {
      main.current.position.lerpVectors(
        new THREE.Vector3(20, 15, 10),
        new THREE.Vector3(25, 8, -5),
        e
      );
      main.current.color.lerpColors(
        new THREE.Color(0xfff8e8),
        new THREE.Color(0xffc891),
        e
      );
    }
  });

  return (
    <>
      <directionalLight
        ref={main}
        intensity={3}
        position={[20, 15, 10]}
        castShadow
      />
      <hemisphereLight intensity={1} />
      <directionalLight position={[-12, 8, -8]} intensity={0.6} />
      <ambientLight intensity={0.4} />
    </>
  );
}

/* -------------------- ENVIRONMENT -------------------- */
function DynamicEnvironment({ progress }) {
  const { scene } = useThree();

  useFrame(() => {
    const t = progress.current;
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const sky = lerpColor(0xc2d9e8, 0x8a9aa8, e);
    scene.background = sky;

    if (scene.fog) scene.fog.color = sky;
  });

  return <fog attach="fog" args={["#c2d9e8", 20, 100]} />;
}

/* -------------------- READY -------------------- */
// Appears together with the boat, so it tells the page that the scene can be seen
function Ready({ onReady }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}

/* -------------------- SCENE -------------------- */
// `progress` is a ref from 0 to 1: how far the visitor has scrolled. `running` stops the drawing while it is off screen.
export default function BoatScene({ progress, running, onReady }) {
  const boat = useRef({ x: 0, z: 0, velocity: 0 });

  return (
    <Canvas
      camera={{ position: [12, 3, 12], fov: 50 }}
      gl={{ antialias: true }}
      frameloop={running ? "always" : "never"}
      shadows
    >
      {/* 🔻 SUSPENSE WRAPPER + LOADER 🔻 */}
      <Suspense fallback={<BoatHeroLoader />}>
        <DynamicLighting progress={progress} />
        <DynamicEnvironment progress={progress} />
        <RealisticWater boat={boat} progress={progress} />
        <BoatModel boat={boat} progress={progress} />
        <CameraRig progress={progress} />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
