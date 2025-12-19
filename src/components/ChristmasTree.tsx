import React, { useRef, useLayoutEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';

const NUM_LEAVES = 8000;
const NUM_DECOR_ICOS = 1000;
const NUM_DECOR_CUBES = 1000;
const NUM_RIBBON = 2000;

interface ParticleData {
  treePos: THREE.Vector3;
  explodePos: THREE.Vector3;
  scale: number;
  color?: THREE.Color;
}

// Helper to generate random point in cone
const getRandomConePoint = (height: number, radiusBase: number) => {
  const y = Math.random() * height; // 0 to height
  const r = (radiusBase * (height - y)) / height; // radius at height y
  const theta = Math.random() * Math.PI * 2;
  const radius = Math.random() * r;
  const x = radius * Math.cos(theta);
  const z = radius * Math.sin(theta);
  return new THREE.Vector3(x, y - height / 2, z);
};

// Helper to generate spiral point
const getSpiralPoint = (t: number, height: number, radiusBase: number, turns: number) => {
  const y = t * height; // t is 0 to 1
  const currentRadius = (radiusBase * (1 - t)) + 0.5; // Tapering
  const angle = t * Math.PI * 2 * turns;
  const x = currentRadius * Math.cos(angle);
  const z = currentRadius * Math.sin(angle);
  return new THREE.Vector3(x, y - height / 2, z);
};

export const ChristmasTree: React.FC = () => {
  const { mode, rotationSpeed } = useStore();
  
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  const decorIcoRef = useRef<THREE.InstancedMesh>(null);
  const decorCubeRef = useRef<THREE.InstancedMesh>(null);
  const ribbonRef = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const tRef = useRef(0);

  // --- Data Generation ---
  // Using useState initializer for lazy one-time generation
  const [leafData] = useState<ParticleData[]>(() => {
    const temp: ParticleData[] = [];
    for (let i = 0; i < NUM_LEAVES; i++) {
      const treePos = getRandomConePoint(10, 3.5);
      const explodePos = new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
      const scale = Math.random() * 0.08 + 0.02; // Smaller leaves
      const color = new THREE.Color(Math.random() > 0.5 ? '#FFB7C5' : '#FF69B4');
      temp.push({ treePos, explodePos, scale, color });
    }
    return temp;
  });

  const [decorIcoData] = useState<ParticleData[]>(() => {
    const temp: ParticleData[] = [];
    for (let i = 0; i < NUM_DECOR_ICOS; i++) {
      const y = Math.random() * 10;
      const r = (3.5 * (10 - y)) / 10;
      const theta = Math.random() * Math.PI * 2;
      const x = (r + 0.2) * Math.cos(theta); 
      const z = (r + 0.2) * Math.sin(theta);
      
      const treePos = new THREE.Vector3(x, y - 5, z);
      const explodePos = new THREE.Vector3((Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25);
      const scale = Math.random() * 0.12 + 0.05; // Smaller decorations
      const color = new THREE.Color(Math.random() > 0.7 ? '#E6E6FA' : '#FFFFFF');
      temp.push({ treePos, explodePos, scale, color });
    }
    return temp;
  });

  const [decorCubeData] = useState<ParticleData[]>(() => {
    const temp: ParticleData[] = [];
    for (let i = 0; i < NUM_DECOR_CUBES; i++) {
      const y = Math.random() * 10;
      const r = (3.5 * (10 - y)) / 10;
      const theta = Math.random() * Math.PI * 2;
      const x = (r + 0.3) * Math.cos(theta); 
      const z = (r + 0.3) * Math.sin(theta);
      
      const treePos = new THREE.Vector3(x, y - 5, z);
      const explodePos = new THREE.Vector3((Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25);
      const scale = Math.random() * 0.1 + 0.05; // Smaller cubes
      const color = new THREE.Color(Math.random() > 0.5 ? '#E6E6FA' : '#FFFFFF');
      temp.push({ treePos, explodePos, scale, color });
    }
    return temp;
  });

  const [ribbonData] = useState<ParticleData[]>(() => {
    const temp: ParticleData[] = [];
    for (let i = 0; i < NUM_RIBBON; i++) {
      const t = i / NUM_RIBBON;
      const treePos = getSpiralPoint(t, 10, 3.8, 3.5);
      const explodePos = new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30);
      const scale = Math.random() * 0.05 + 0.01; // Smaller ribbon particles
      temp.push({ treePos, explodePos, scale });
    }
    return temp;
  });

  const [sparklesPos] = useState(() => new Float32Array(60).map(() => (Math.random() - 0.5) * 3));

  // --- Initialization ---

  useLayoutEffect(() => {
    const tempObj = new THREE.Object3D();
    
    const initMesh = (ref: React.RefObject<THREE.InstancedMesh>, data: ParticleData[]) => {
       if (!ref.current) return;
       data.forEach((d, i) => {
         tempObj.position.copy(d.treePos);
         tempObj.scale.setScalar(d.scale);
         tempObj.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
         tempObj.updateMatrix();
         ref.current!.setMatrixAt(i, tempObj.matrix);
         if (d.color) ref.current!.setColorAt(i, d.color);
       });
       ref.current.instanceMatrix.needsUpdate = true;
    };

    initMesh(leavesRef, leafData);
    initMesh(decorIcoRef, decorIcoData);
    initMesh(decorCubeRef, decorCubeData);
    initMesh(ribbonRef, ribbonData);

  }, [leafData, decorIcoData, decorCubeData, ribbonData]);


  // --- Animation Loop ---

  useFrame((state, delta) => {
    // 1. Group Rotation
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.2;
      if (rotationSpeed !== 0) {
         groupRef.current.rotation.y += rotationSpeed * delta * 2;
      }
    }

    // 2. Particle Transition
    const targetMode = mode === 'TREE' ? 0 : 1;
    tRef.current = THREE.MathUtils.lerp(tRef.current, targetMode, delta * 2);
    const t = tRef.current;

    const dummy = new THREE.Object3D();
    
    const updateMesh = (ref: React.RefObject<THREE.InstancedMesh>, data: ParticleData[], count: number, rotateSpeed: number) => {
        if (!ref.current) return;
        for (let i = 0; i < count; i++) {
            const d = data[i];
            const currentPos = new THREE.Vector3().lerpVectors(d.treePos, d.explodePos, t);
            dummy.position.copy(currentPos);
            dummy.scale.setScalar(d.scale);
            dummy.rotation.set(
              i * 0.1 + state.clock.elapsedTime * rotateSpeed, 
              i * 0.1 + state.clock.elapsedTime * (rotateSpeed * 0.5), 
              0
            );
            dummy.updateMatrix();
            ref.current.setMatrixAt(i, dummy.matrix);
        }
        ref.current.instanceMatrix.needsUpdate = true;
    };

    updateMesh(leavesRef, leafData, NUM_LEAVES, 0.2);
    updateMesh(decorIcoRef, decorIcoData, NUM_DECOR_ICOS, 0.5);
    updateMesh(decorCubeRef, decorCubeData, NUM_DECOR_CUBES, 0.5);
    updateMesh(ribbonRef, ribbonData, NUM_RIBBON, 1.0);
    
    // Update Star
    if (starRef.current) {
        const starTargetY = 5.2;
        const starExplodePos = new THREE.Vector3(0, 15, 0); 
        starRef.current.position.lerpVectors(
            new THREE.Vector3(0, starTargetY, 0),
            starExplodePos,
            t
        );
        starRef.current.rotation.y += delta;
        starRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }

  });

  return (
    <group ref={groupRef}>
      {/* Leaves - Pink Octahedrons */}
      <instancedMesh ref={leavesRef} args={[undefined, undefined, NUM_LEAVES]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial 
          roughness={0.2} 
          metalness={0.8}
          emissive="#ff0066"
          emissiveIntensity={0.8}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      {/* Decorations - Icosahedrons */}
      <instancedMesh ref={decorIcoRef} args={[undefined, undefined, NUM_DECOR_ICOS]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial 
          roughness={0.1} 
          metalness={0.9} 
          emissive="#ffccff" 
          emissiveIntensity={0.9}
          toneMapped={false}
        />
      </instancedMesh>

       {/* Decorations - Cubes */}
       <instancedMesh ref={decorCubeRef} args={[undefined, undefined, NUM_DECOR_CUBES]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
          roughness={0.1} 
          metalness={0.9} 
          emissive="#ffffff" 
          emissiveIntensity={1.2}
          toneMapped={false} 
        />
      </instancedMesh>

      {/* Ribbon - Tiny Tetrahedrons */}
      <instancedMesh ref={ribbonRef} args={[undefined, undefined, NUM_RIBBON]}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="white" toneMapped={false} />
      </instancedMesh>

      {/* Star */}
      <group ref={starRef}>
        <mesh>
            <cylinderGeometry args={[0, 0.8, 0.2, 5]} />
            <meshBasicMaterial color="#FFD700" toneMapped={false} />
        </mesh>
         <mesh rotation={[0,0,Math.PI]} position={[0,0,0]}>
            <cylinderGeometry args={[0, 0.8, 0.2, 5]} />
            <meshBasicMaterial color="#FFD700" toneMapped={false} />
        </mesh>
         <points>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" count={20} array={sparklesPos} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial size={0.2} color="white" transparent opacity={0.8} />
         </points>
      </group>
    </group>
  );
};
