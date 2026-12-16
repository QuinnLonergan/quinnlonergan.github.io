/** Per-frame values shared between scene parts. Mutated, never rendered. */
export const fx = {
  /** current TV power 0..1 */
  power: 0,
  /** 0..1 how "lights on" the room is (boot flicker, dims on contact) */
  room: 0,
  /** current colour of the light the screen throws (for the floor glow) */
  glow: null as import("three").Color | null,
  /** screen light strength, 0..~1.4 */
  glowStrength: 0,
};
