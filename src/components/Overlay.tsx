import React from 'react';
import { useStore } from '../store';
import clsx from 'clsx';

export const Overlay: React.FC = () => {
  const { started, setStarted, setGestureMode, muted, setMuted, gestureMode } = useStore();

  if (!started) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black/60 backdrop-blur-md text-white">
        <h1 className="text-6xl md:text-8xl font-serif tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white to-pink-300 mb-12 drop-shadow-[0_0_15px_rgba(255,105,180,0.8)]">
          DREAMYXMAS
        </h1>
        
        <div className="flex flex-col md:flex-row gap-8">
          <button 
            onClick={() => setStarted(true)}
            className="px-8 py-3 border border-white/30 rounded-full hover:bg-white/10 hover:border-pink-400 transition-all duration-300 text-lg tracking-wider"
          >
            ENTER
          </button>
          
          <button 
            onClick={() => {
              setGestureMode(true);
              setStarted(true);
            }}
            className="px-8 py-3 border border-white/30 rounded-full hover:bg-white/10 hover:border-pink-400 transition-all duration-300 text-lg tracking-wider flex items-center gap-2 group"
          >
            <span>GESTURE MODE</span>
            <span className="w-2 h-2 rounded-full bg-pink-500 group-hover:animate-pulse" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* HUD */}
      <div className="absolute top-0 right-0 p-6 z-40">
        <button 
          onClick={() => setMuted(!muted)}
          className="text-white/70 hover:text-pink-300 transition-colors"
        >
          {muted ? (
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
               <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 21 12l-3.75 2.25m-6-2.25 6 2.25V9.75L11.25 12 5.25 6v12l6-6Zm-6 2.25 6 2.25V9.75" />
               <path strokeLinecap="round" strokeLinejoin="round" d="M16 3h5v5M16 21h5v-5" /> 
               {/* Simplified mute icon representation */}
               <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
             </svg>
          ) : (
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
               <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
             </svg>
          )}
        </button>
      </div>

      {/* Mode Indicator */}
      <div className="absolute bottom-6 left-6 text-white/50 text-sm z-40 font-mono">
        {gestureMode ? (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/>
            MEDIA PIPE ACTIVE
          </div>
        ) : (
          <div>CLICK TO INTERACT</div>
        )}
      </div>

       {/* Camera Preview Container (populated by GestureController) */}
      <div 
        id="camera-preview" 
        className={clsx(
            "absolute bottom-6 right-6 w-32 h-24 bg-black/50 border border-white/20 rounded-lg overflow-hidden z-40 transition-opacity duration-500",
            gestureMode ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

       {/* Gesture Instructions */}
      {gestureMode && (
          <div className="absolute top-6 left-6 text-white/70 text-sm z-40 bg-black/40 p-4 rounded-lg backdrop-blur-sm border border-white/10">
              <p className="font-bold mb-2 text-pink-300">GESTURES</p>
              <ul className="space-y-1">
                  <li>✊ Fist: Form Tree</li>
                  <li>🖐️ Open: Explode</li>
                  <li>👋 Move: Rotate</li>
              </ul>
          </div>
      )}
    </>
  );
};

