import React, { useRef, useLayoutEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store';

const NUM_LEAVES = 8000;
const NUM_DECOR_ICOS = 1000;
const NUM_DECOR_CUBES = 1000;
const NUM_RIBBON = 2000;

// ===== EXPLODE RANGE SETTINGS =====
// These values control how far particles fly when in EXPLODE state.
// Increase these values to make particles spread further.
// Decrease to keep them closer to center.
const EXPLODE_RANGE_LEAVES = 20;      // Range for pink leaves (original: 20)
const EXPLODE_RANGE_DECORATIONS = 25; // Range for white decorations (original: 25)
const EXPLODE_RANGE_RIBBON = 30;      // Range for ribbon particles (original: 30)
// ==================================

// Good words list
const GOOD_WORDS = [
  "Merry Xmas", "Happy New Year", "Joy", "圣诞快乐", 
  "Love", "Hope", "发财", "暴富", "2026", "变美"
];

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
// PARAMETERS FOR RIBBON:
// radiusBase: Base radius of the spiral at the bottom. Increase this to move ribbon further from tree.
// turns: Number of times the ribbon wraps around the tree.
const getSpiralPoint = (t: number, height: number, radiusBase: number, turns: number) => {
  const y = t * height; // t is 0 to 1
  const currentRadius = (radiusBase * (1 - t)) + 0.5; // Tapering
  const angle = t * Math.PI * 2 * turns;
  const x = currentRadius * Math.cos(angle);
  const z = currentRadius * Math.sin(angle);
  
  // Add some randomness to make the ribbon "wider" (thicker band)
  // WIDTH ADJUSTMENT: Change the 0.3 multiplier to make ribbon wider/thinner
  const spread = 0.3; 
  const offsetX = (Math.random() - 0.5) * spread;
  const offsetY = (Math.random() - 0.5) * spread;
  const offsetZ = (Math.random() - 0.5) * spread;

  return new THREE.Vector3(x + offsetX, y - height / 2 + offsetY, z + offsetZ);
};

// Component for Floating Words
const FloatingWords = ({ mode }: { mode: 'TREE' | 'EXPLODE' }) => {
  const words = useMemo(() => {
    return GOOD_WORDS.map((word, i) => {
      // Random position in a sphere/cloud
      const phi = Math.acos(-1 + (2 * i) / GOOD_WORDS.length);
      const theta = Math.sqrt(GOOD_WORDS.length * Math.PI) * phi;
      
      // Use a deterministic pseudo-random based on index to satisfy linter
      const pseudoRandom = (seed: number) => {
          const x = Math.sin(seed) * 10000;
          return x - Math.floor(x);
      };

      const r = 12 + pseudoRandom(i) * 8; // Radius 12-20
      
      return {
        text: word,
        position: new THREE.Vector3(
          r * Math.cos(theta) * Math.sin(phi),
          (pseudoRandom(i + 1) - 0.5) * 10, // Vertical spread
          r * Math.sin(theta) * Math.sin(phi)
        ),
        rotation: new THREE.Euler(
          (pseudoRandom(i + 2) - 0.5) * 0.5,
          (pseudoRandom(i + 3) - 0.5) * 0.5,
          (pseudoRandom(i + 4) - 0.5) * 0.2
        ),
        scale: 0.8 + pseudoRandom(i + 5) * 0.5
      };
    });
  }, []);

  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
        // Subtle floating animation
        groupRef.current.children.forEach((child, i) => {
            child.position.y += Math.sin(state.clock.elapsedTime + i) * 0.005;
        });
        
        // Visibility transition based on mode
        const targetScale = mode === 'EXPLODE' ? 1 : 0;
        
        groupRef.current.children.forEach((child) => {
             // Scale transition
             child.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.05);
             
             // Opacity transition (via uniform if accessible, or just via scale effectively hiding it)
             // Since we use custom material on Text, standard material opacity might work if referenced correctly.
             // But managing 10 materials is fine.
             // Let's rely on scale -> 0 to hide them effectively.
        });
    }
  });

  return (
    <group ref={groupRef}>
      {words.map((w, i) => (
        <Text
          key={i}
          position={w.position}
          rotation={w.rotation}
          scale={mode === 'EXPLODE' ? w.scale : 0}
          font="/fonts/SourceHanSansCN-Regular.otf"
          fontSize={2}
          color="#ffccff"
          anchorX="center"
          anchorY="middle"
          fillOpacity={mode === 'EXPLODE' ? 0.9 : 0}
          strokeWidth={0.02}
          strokeColor="#ffffff"
        >
          {w.text}
          <meshStandardMaterial 
             attach="material" 
             emissive="#ff0066" 
             emissiveIntensity={2} 
             toneMapped={false}
             transparent
             opacity={mode === 'EXPLODE' ? 1 : 0}
          />
        </Text>
      ))}
    </group>
  );
};

export const ChristmasTree: React.FC = () => {
  const { mode, rotationSpeed, gestureMode, isHandDetected } = useStore();
  
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  const decorIcoRef = useRef<THREE.InstancedMesh>(null);
  const decorCubeRef = useRef<THREE.InstancedMesh>(null);
  const ribbonRef = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const tRef = useRef(0);
  
  // Ribbon Animation Refs
  const ribbonProgressRef = useRef(gestureMode ? 0 : 1); // Start invisible in gesture mode
  const lastHandDetectedTimeRef = useRef(0);

  // Reset ribbon when entering/exiting gesture mode
  useLayoutEffect(() => {
     if (gestureMode) {
         ribbonProgressRef.current = 0;
         lastHandDetectedTimeRef.current = 0;
     } else {
         ribbonProgressRef.current = 1;
     }
  }, [gestureMode]);

  // --- Data Generation ---
  // Using useState initializer for lazy one-time generation
  const [leafData] = useState<ParticleData[]>(() => {
    const temp: ParticleData[] = [];
    for (let i = 0; i < NUM_LEAVES; i++) {
      const treePos = getRandomConePoint(10, 3.5);
      // EXPLODE position: controlled by EXPLODE_RANGE_LEAVES constant
      const explodePos = new THREE.Vector3(
        (Math.random() - 0.5) * EXPLODE_RANGE_LEAVES, 
        (Math.random() - 0.5) * EXPLODE_RANGE_LEAVES, 
        (Math.random() - 0.5) * EXPLODE_RANGE_LEAVES
      );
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
      // EXPLODE position: controlled by EXPLODE_RANGE_DECORATIONS constant
      const explodePos = new THREE.Vector3(
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS, 
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS, 
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS
      );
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
      // EXPLODE position: controlled by EXPLODE_RANGE_DECORATIONS constant
      const explodePos = new THREE.Vector3(
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS, 
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS, 
        (Math.random() - 0.5) * EXPLODE_RANGE_DECORATIONS
      );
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
      // RIBBON ADJUSTMENT:
      // Increased radiusBase from 3.8 to 4.5 to increase gap from tree.
      const treePos = getSpiralPoint(t, 10, 4.5, 3.5); 
      // EXPLODE position: controlled by EXPLODE_RANGE_RIBBON constant
      const explodePos = new THREE.Vector3(
        (Math.random() - 0.5) * EXPLODE_RANGE_RIBBON, 
        (Math.random() - 0.5) * EXPLODE_RANGE_RIBBON, 
        (Math.random() - 0.5) * EXPLODE_RANGE_RIBBON
      );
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
            
            // Edge dimming in EXPLODE state
            // Only apply when t > 0.3 (transitioning to or in EXPLODE)
            if (t > 0.3 && d.color) {
                // Calculate distance from center (in XY plane for portrait orientation)
                const distFromCenter = Math.sqrt(
                    currentPos.x * currentPos.x + 
                    currentPos.y * currentPos.y
                );
                
                // EDGE DIMMING THRESHOLD: Start dimming at distance 12, fully dark at 18
                // Adjust these values to control the dimming zone width
                const dimStart = 10;
                const dimEnd = 18;
                
                // DIMMING CURVE POWER: Controls how fast brightness drops off
                // 1 = linear, 2 = quadratic (smooth), 3 = cubic (faster), 4+ = very aggressive
                // Higher values = faster darkening towards edges
                // 下降亮度的速度，越大越快
                const dimmingPower = 3.5; // Increased from 2 for faster falloff
                
                let dimFactor = 1.0;
                if (distFromCenter > dimStart) {
                    dimFactor = 1.0 - Math.min(1.0, (distFromCenter - dimStart) / (dimEnd - dimStart));
                    // Apply power curve for non-linear falloff
                    dimFactor = Math.pow(dimFactor, dimmingPower);
                }
                
                // Apply dimming by darkening the color
                const dimmedColor = d.color.clone().multiplyScalar(dimFactor);
                ref.current.setColorAt(i, dimmedColor);
            } else if (d.color) {
                // Reset to original color when in TREE state
                ref.current.setColorAt(i, d.color);
            }
        }
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) {
            ref.current.instanceColor.needsUpdate = true;
        }
    };

    // eslint-disable-next-line react-hooks/immutability
    updateMesh(leavesRef, leafData, NUM_LEAVES, 0.2);
    // eslint-disable-next-line react-hooks/immutability
    updateMesh(decorIcoRef, decorIcoData, NUM_DECOR_ICOS, 0.5);
    // eslint-disable-next-line react-hooks/immutability
    updateMesh(decorCubeRef, decorCubeData, NUM_DECOR_CUBES, 0.5);
    
    // Ribbon Logic (UpdateMesh for Ribbon)
    // We handle ribbon separately to implement the growing animation
    
    // Determine target progress based on gesture mode and hand detection
    let targetRibbonProgress = 1;
    
    if (gestureMode) {
        if (isHandDetected) {
            targetRibbonProgress = 1;
            lastHandDetectedTimeRef.current = state.clock.elapsedTime;
        } else {
            // Check delay
            // If hand was never detected yet (start of session), stay at 0
            if (lastHandDetectedTimeRef.current === 0) {
                targetRibbonProgress = 0;
            } else {
                const timeSinceLastDetection = state.clock.elapsedTime - lastHandDetectedTimeRef.current;
                if (timeSinceLastDetection > 10) {
                    targetRibbonProgress = 0;
                } else {
                    targetRibbonProgress = 1; // Keep visible during 10s wait
                }
            }
        }
    } else {
        // Normal mode (click interaction), ribbon always full
        targetRibbonProgress = 1;
    }

    // Lerp ribbon progress
    // If appearing, go faster. If disappearing, go slower.
    const ribbonSpeed = targetRibbonProgress > ribbonProgressRef.current ? 0.5 : 0.2;
    ribbonProgressRef.current = THREE.MathUtils.lerp(ribbonProgressRef.current, targetRibbonProgress, delta * ribbonSpeed);

    if (ribbonRef.current) {
        const progress = ribbonProgressRef.current;
        for (let i = 0; i < NUM_RIBBON; i++) {
             // i goes from 0 to NUM_RIBBON-1. 
             // Normalized i: 0 (bottom) to 1 (top).
             // If normalized i > progress, scale = 0.
             const normalizedIndex = i / NUM_RIBBON;
             
             const d = ribbonData[i];
             const currentPos = new THREE.Vector3().lerpVectors(d.treePos, d.explodePos, t);
             dummy.position.copy(currentPos);
             
             // Scale logic for growth
             let scale = d.scale;
             if (gestureMode) {
                 if (normalizedIndex > progress) {
                     scale = 0;
                 } else {
                     // Smooth tip of growth
                     const distToTip = progress - normalizedIndex;
                     if (distToTip < 0.1) {
                         scale = d.scale * (distToTip / 0.1);
                     }
                 }
             }

             dummy.scale.setScalar(scale);
             dummy.rotation.set(0, state.clock.elapsedTime, 0);
             dummy.updateMatrix();
             ribbonRef.current.setMatrixAt(i, dummy.matrix);
        }
        ribbonRef.current.instanceMatrix.needsUpdate = true;
    }

    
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

      {/* Floating Words */}
      <FloatingWords mode={mode} />
    </group>
  );
};
