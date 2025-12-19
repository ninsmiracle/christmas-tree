import { create } from 'zustand';

export type AppMode = 'TREE' | 'EXPLODE';

interface AppState {
  started: boolean;
  gestureMode: boolean;
  muted: boolean;
  mode: AppMode;
  rotationSpeed: number;
  isHandDetected: boolean;
  setStarted: (started: boolean) => void;
  setGestureMode: (enabled: boolean) => void;
  setMuted: (muted: boolean) => void;
  toggleMode: () => void;
  setMode: (mode: AppMode) => void;
  setRotationSpeed: (speed: number) => void;
  setHandDetected: (detected: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  started: false,
  gestureMode: false,
  muted: true, // Default muted for autoplay policies
  mode: 'TREE',
  rotationSpeed: 0,
  isHandDetected: false,
  setStarted: (started) => set({ started }),
  setGestureMode: (gestureMode) => set({ gestureMode }),
  setMuted: (muted) => set({ muted }),
  toggleMode: () => set((state) => ({ mode: state.mode === 'TREE' ? 'EXPLODE' : 'TREE' })),
  setMode: (mode) => set({ mode }),
  setRotationSpeed: (rotationSpeed) => set({ rotationSpeed }),
  setHandDetected: (isHandDetected) => set({ isHandDetected }),
}));
