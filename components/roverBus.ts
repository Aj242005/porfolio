/**
 * Mutable rover telemetry bus — written every frame by the Rover system,
 * read by the Minimap's rAF loop without triggering React renders.
 */
export const roverState = {
  x: 0,
  z: 8,
  heading: 0,
};
