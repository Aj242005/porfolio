"use client";

/**
 * Tilt-steering hook (from the provided useDeviceTilt.ts): reads device
 * `gamma` for left-right steering, handles the iOS 13+ permission gate,
 * smooths raw sensor jitter.
 */

import { useCallback, useEffect, useRef, useState } from "react";

type TiltState = {
  beta: number;
  gamma: number;
  supported: boolean;
  permissionGranted: boolean;
  permissionDenied: boolean;
};

const SMOOTHING = 0.15;

export function useDeviceTilt() {
  const [state, setState] = useState<TiltState>({
    beta: 0,
    gamma: 0,
    supported: false,
    permissionGranted: false,
    permissionDenied: false,
  });

  const smoothedGamma = useRef(0);
  const smoothedBeta = useRef(0);

  useEffect(() => {
    const isSupported =
      typeof window !== "undefined" && "DeviceOrientationEvent" in window;
    setState((s) => ({ ...s, supported: isSupported }));
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const DOE = (window as any).DeviceOrientationEvent;

    if (DOE && typeof DOE.requestPermission === "function") {
      try {
        const result = await DOE.requestPermission();
        const granted = result === "granted";
        setState((s) => ({
          ...s,
          supported: true,
          permissionGranted: granted,
          permissionDenied: !granted,
        }));
        return granted;
      } catch {
        setState((s) => ({ ...s, permissionDenied: true }));
        return false;
      }
    }

    if (DOE) {
      setState((s) => ({ ...s, supported: true, permissionGranted: true }));
      return true;
    }

    setState((s) => ({ ...s, supported: false, permissionDenied: true }));
    return false;
  }, []);

  useEffect(() => {
    if (!state.permissionGranted) return;

    const handler = (e: DeviceOrientationEvent) => {
      const rawGamma = e.gamma ?? 0;
      const rawBeta = e.beta ?? 0;
      smoothedGamma.current += (rawGamma - smoothedGamma.current) * SMOOTHING;
      smoothedBeta.current += (rawBeta - smoothedBeta.current) * SMOOTHING;
      setState((s) => ({
        ...s,
        gamma: smoothedGamma.current,
        beta: smoothedBeta.current,
      }));
    };

    window.addEventListener("deviceorientation", handler);
    return () => window.removeEventListener("deviceorientation", handler);
  }, [state.permissionGranted]);

  return { ...state, requestPermission };
}
