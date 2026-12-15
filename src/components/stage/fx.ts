/** Per-frame values shared between scene parts and post-processing. Mutated, never rendered. */
export const fx = {
  /** set to 1 on channel change; Effects decays it (chromatic aberration spike) */
  kick: 0,
  /** current TV power 0..1 */
  power: 0,
  /** 0..1 how "lights on" the room is (boot flicker, dims on contact) */
  room: 0,
};
