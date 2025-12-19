import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { useStore } from '../store';

// Helper functions
const dist = (p1: NormalizedLandmark, p2: NormalizedLandmark) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

const countOpenFingers = (landmarks: NormalizedLandmark[]) => {
  const wrist = landmarks[0];
  const tips = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
  let openCount = 0;
  
  tips.forEach(tipIdx => {
      const tip = landmarks[tipIdx];
      const d = dist(tip, wrist);
      // Threshold based on empirical testing (reference uses 0.25)
      if (d > 0.25) openCount++;
  });
  
  return openCount;
};

export const GestureController: React.FC = () => {
  const { gestureMode, setMode, setRotationSpeed, setHandDetected, mode } = useStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);
  const cursorRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode); // Track current mode for hysteresis

  // Sync ref with store
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Initialize MediaPipe
  useEffect(() => {
    if (!gestureMode) return;

    const init = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        setHandLandmarker(landmarker);
      } catch (error) {
        console.error("Failed to initialize MediaPipe:", error);
      }
    };
    init();

    return () => {
        // Cleanup if needed
    };
  }, [gestureMode]);

  // Start Camera & Loop
  useEffect(() => {
    if (!gestureMode || !handLandmarker) return;

    let videoElement: HTMLVideoElement | null = null;
    let lastVideoTime = -1;

    const predictWebcam = () => {
        if (!handLandmarker || !videoRef.current) return;
        
        // Only predict if video has changed
        if (videoRef.current.currentTime !== lastVideoTime && videoRef.current.readyState >= 2) {
            lastVideoTime = videoRef.current.currentTime;
            
            // Resize canvas to match video (optional, but good for drawing debug if needed)
            if (canvasRef.current && videoRef.current.videoWidth > 0) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
            }

            const startTimeMs = performance.now();
            const result: HandLandmarkerResult = handLandmarker.detectForVideo(videoRef.current, startTimeMs);

            if (result.landmarks && result.landmarks.length > 0) {
                setHandDetected(true);
                const landmarks = result.landmarks[0];
                
                // 1. Update Cursor (Index finger tip: 8)
                const x = (1 - landmarks[8].x) * window.innerWidth;
                const y = landmarks[8].y * window.innerHeight;
                
                if (cursorRef.current) {
                    cursorRef.current.style.transform = `translate(${x}px, ${y}px)`;
                    cursorRef.current.style.opacity = '1';
                }

                // 2. Gesture Logic with Hysteresis
                const openFingers = countOpenFingers(landmarks);
                
                // State Transition Logic
                // Open Hand (>= 3 fingers) -> EXPLODE
                // Fist (<= 1 finger) -> TREE
                // Between (2 fingers) -> Maintain current state (Hysteresis)
                
                if (openFingers >= 3) {
                     if (modeRef.current !== 'EXPLODE') {
                         setMode('EXPLODE');
                     }
                     if (cursorRef.current) cursorRef.current.style.borderColor = '#00FFFF'; // Cyan for Explode
                } else if (openFingers <= 1) {
                     if (modeRef.current !== 'TREE') {
                         setMode('TREE');
                     }
                     if (cursorRef.current) cursorRef.current.style.borderColor = '#FF69B4'; // Pink for Tree
                }
                
                // 3. Rotation Control
                // Map hand X position (0-1) to rotation speed
                // 0.5 is center (0 speed). 
                // Left (<0.5) rotates one way, Right (>0.5) rotates other.
                // Apply a deadzone in the middle (0.45 - 0.55) to allow stopping.
                const handX = 1 - landmarks[0].x; // Mirroring: 0 to 1
                let speed = 0;
                
                if (handX < 0.4) {
                    // Left side: Slow rotation left
                    // Map 0.0-0.4 to -maxSpeed...0
                    // Actually, closer to edge = faster? Or constant slow?
                    // User said "slow movement".
                    // Let's use linear mapping but capped at low speed.
                    speed = (handX - 0.4) * 2; // Result -0.8 to 0
                } else if (handX > 0.6) {
                    // Right side
                    speed = (handX - 0.6) * 2; // Result 0 to 0.8
                }
                
                // Apply global slow-down factor
                speed *= 0.5; // Reduce overall sensitivity
                
                setRotationSpeed(speed);

            } else {
                setHandDetected(false);
                if (cursorRef.current) cursorRef.current.style.opacity = '0';
                setRotationSpeed(0); // Stop rotation if no hand
            }
        }

        requestRef.current = requestAnimationFrame(predictWebcam);
    };

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoElement = videoRef.current;
                videoElement.srcObject = stream;
                // Wait for data to be loaded
                videoElement.addEventListener("loadeddata", predictWebcam);
            }
        } catch (err) {
            console.error("Error accessing webcam:", err);
        }
    };
    
    startCamera();

    return () => {
        if (videoElement && videoElement.srcObject) {
            const tracks = (videoElement.srcObject as MediaStream).getTracks();
            tracks.forEach(track => track.stop());
            videoElement.removeEventListener("loadeddata", predictWebcam);
        }
        cancelAnimationFrame(requestRef.current);
    };
  }, [gestureMode, handLandmarker, setMode, setRotationSpeed, setHandDetected]); // Remove mode from deps to avoid re-binding loop

  if (!gestureMode) return null;

  return (
    <>
        {/* Cursor */}
        <div 
            ref={cursorRef}
            className="fixed top-0 left-0 w-8 h-8 rounded-full border-2 border-white pointer-events-none z-[100] transition-opacity duration-200 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_rgba(255,255,255,0.8)]"
            style={{ opacity: 0 }}
        />
        
        {/* Hidden processing video */}
        <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 w-24 h-18 sm:w-32 sm:h-24 z-30 overflow-hidden rounded-lg border border-white/20 bg-black rotate-y-180 transform scale-x-[-1]">
             <video 
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
             />
        </div>
    </>
  );
};
