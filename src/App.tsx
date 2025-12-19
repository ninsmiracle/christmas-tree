import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, SpotLight, OrbitControls, Html } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Overlay } from './components/Overlay';
import { ChristmasTree } from './components/ChristmasTree';
import { GestureController } from './components/GestureController';
import { useStore } from './store';
import { useEffect, useRef, Suspense } from 'react';

const Scene = () => {
  const { toggleMode } = useStore();
  
  // Audio handling
  const { muted, started } = useStore();
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.volume = 0.5;
        if (started && !muted) {
            audioRef.current.play().catch(() => {});
        } else {
            audioRef.current.pause();
        }
    }
  }, [started, muted]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={1.5} />
      <directionalLight position={[10, 10, 5]} intensity={2} color="#ffccdd" />

      <SpotLight 
        position={[0, 20, 0]} 
        angle={0.8} 
        penumbra={1} 
        intensity={300} 
        color="#FFB7C5"
        castShadow
        distance={50}
      />
      
      {/* Additional filler lights for volume */}
      <pointLight position={[-10, 5, -10]} intensity={20} color="#ff0088" distance={30} />
      <pointLight position={[10, 5, 10]} intensity={20} color="#00ffff" distance={30} />

      {/* Environment lighting removed to prevent network errors, using standard lights instead */}
      {/* <Environment preset="city" /> */}

      <group onClick={(e) => {
        // Prevent click when interacting with specific UI if needed, 
        // but here global click toggles mode
        e.stopPropagation();
        toggleMode();
      }}>
        <ChristmasTree />
      </group>

      <ContactShadows opacity={0.5} scale={30} blur={2} far={10} resolution={256} color="#000000" />

      <EffectComposer disableNormalPass>
        <Bloom luminanceThreshold={0.8} mipmapBlur intensity={2.0} radius={0.6} />
        <Vignette eskil={false} offset={0.1} darkness={0.9} />
      </EffectComposer>
      
      <OrbitControls 
        enablePan={false} 
        enableZoom={true} 
        minDistance={10} 
        maxDistance={40}
        // Auto-rotate if not in gesture mode manipulation? 
        // The requirements say "tree in any state should keep slow self-rotation".
        // This is handled in ChristmasTree component manually to combine with gesture speed.
        enableRotate={true}
      />
      
      {/* Background Audio - Placeholder URL */}
      <Html>
         <audio ref={audioRef} loop src="https://assets.mixkit.co/music/preview/mixkit-christmas-magic-2895.mp3" />
      </Html>
    </>
  );
};

function App() {
  return (
    <div className="w-full h-screen bg-[#050103]">
      <Overlay />
      <GestureController />
      
      <Canvas
        shadows
        camera={{ position: [0, 0, 25], fov: 45 }}
        dpr={[1, 2]} // Optimization for varying pixel ratios
        gl={{ antialias: false }} // Post-processing handles AA usually, or explicit multisampling
      >
        <Suspense fallback={null}>
           <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;
