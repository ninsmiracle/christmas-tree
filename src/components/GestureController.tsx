import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { useStore } from '../store';

// Helper functions
const dist = (p1: NormalizedLandmark, p2: NormalizedLandmark) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

const isHandFist = (landmarks: NormalizedLandmark[]) => {
  const wrist = landmarks[0];
  const fingers = [
      { tip: 8, mcp: 5 },
      { tip: 12, mcp: 9 },
      { tip: 16, mcp: 13 },
      { tip: 20, mcp: 17 }
  ];
  
  let curledCount = 0;
  fingers.forEach(({tip, mcp}) => {
      const dTip = dist(landmarks[tip], wrist);
      const dMcp = dist(landmarks[mcp], wrist);
      if (dTip < dMcp * 1.2) curledCount++; // Tip is roughly as close or closer than knuckle
  });
  
  return curledCount >= 3; // 3 or more fingers curled -> Fist
};

export const GestureController: React.FC = () => {
  const { gestureMode, setMode, setRotationSpeed, setHandDetected } = useStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);
  const cursorRef = useRef<HTMLDivElement>(null);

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

    const predictWebcam = () => {
        if (!handLandmarker || !videoRef.current) return;
        
        // Resize canvas to match video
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
            // Mirror x coordinate because video is mirrored
            const x = (1 - landmarks[8].x) * window.innerWidth;
            const y = landmarks[8].y * window.innerHeight;
            
            if (cursorRef.current) {
                cursorRef.current.style.transform = `translate(${x}px, ${y}px)`;
                cursorRef.current.style.opacity = '1';
            }

            // 2. Gesture Logic
            
            // Refined Open/Close Logic
            const isFist = isHandFist(landmarks);
            
            if (isFist) {
                setMode('TREE');
                setRotationSpeed(0);
                 if (cursorRef.current) cursorRef.current.style.borderColor = '#FF69B4'; // Pink for Tree
            } else {
                setMode('EXPLODE');
                if (cursorRef.current) cursorRef.current.style.borderColor = '#00FFFF'; // Cyan for Explode
                
                // 3. Rotation Control (Only when open)
                // Map hand X position (0-1) to rotation speed
                const handX = 1 - landmarks[0].x; // 0 to 1
                const speed = (handX - 0.5) * 5; // Sensitivity 5
                setRotationSpeed(speed);
            }

        } else {
            setHandDetected(false);
            if (cursorRef.current) cursorRef.current.style.opacity = '0';
            setRotationSpeed(0); // Stop rotation if no hand
        }

        requestRef.current = requestAnimationFrame(predictWebcam);
    };

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoElement = videoRef.current;
                videoElement.srcObject = stream;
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
  }, [gestureMode, handLandmarker, setMode, setRotationSpeed, setHandDetected]);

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
        <div className="fixed bottom-6 right-6 w-32 h-24 z-30 overflow-hidden rounded-lg border border-white/20 bg-black rotate-y-180 transform scale-x-[-1]">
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
