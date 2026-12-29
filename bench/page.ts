import type { Frame } from "@tonewright/scena";
import { scene, sequence } from "./character/scene.js";
import { time } from "./timing.js";

const SAMPLES = 48;
const ROUNDS = 4;

async function measure(hardware: boolean, interactive: boolean) {
  const canvas = document.querySelector("canvas")!;
  const { viewer, cases, stats, camera, hidden } = scene(canvas);
  try {
    await viewer.ready();
    const gl = canvas.getContext("webgl2")!;
    function draw(frame: Frame) {
      if (!viewer.draw(frame)) throw Error("Incomplete benchmark frame.");
    }
    async function read(frame: Frame) {
      draw(frame);
      const image = await viewer.capture();
      if (!image) throw Error("Missing benchmark image.");
      return image.data;
    }

    // Finish the first shader compilation and buffer allocation before taking the reference.
    await read(cases.daylight);
    const reference = await read(cases.daylight);
    if (!reference.some((v, i) => i % 4 === 3 && v > 0)) throw Error("Empty character.");
    const controls = sequence(cases.daylight, camera, 4);
    for (const [name, frame] of Object.entries({
      detail: hidden, unmarked: cases.unmarked, plain: cases.plain, indoor: cases.indoor,
      orbit: controls.orbit[0], pose: controls.pose[0], light: controls.relight[0],
    })) {
      const changed = await read(frame);
      if (!changed.some((v, i) => i % 4 === 3 && v > 0)) throw Error(name + " is empty.");
      if (changed.every((v, i) => v === reference[i])) throw Error(name + " had no effect.");
    }
    async function replay() {
      const restored = await read(cases.daylight);
      let count = 0, peak = 0;
      for (let i = 0; i < restored.length; i++) {
        const delta = Math.abs(restored[i] - reference[i]);
        if (delta) count++;
        peak = Math.max(peak, delta);
      }
      if (count) throw Error("Layered replay changed " + count + " channels, peak delta " + peak + ".");
      if (gl.getError() !== gl.NO_ERROR) throw Error("WebGL error during character benchmark.");
    }
    await replay();
    await replay();
    const batches = [];
    if (hardware) {
      const jobs = Object.entries(cases).map(([name, frame]) => ({ name, motions: sequence(frame, camera, SAMPLES) }));
      for (let round = 0; round < ROUNDS; round++) {
        for (let i = 0; i < jobs.length; i++) {
          const { name, motions } = jobs[(i + round) % jobs.length];
          for (const [motion, frames] of Object.entries(motions)) {
            // Prime the pose, mask and depth state for this motion before starting its timers.
            draw(frames[frames.length - 1]);
            const result = await time(gl, frames, draw, interactive);
            batches.push({ round, name, motion, ...result });
          }
        }
        await replay();
      }
    }
    return { ...stats, samples: SAMPLES, rounds: ROUNDS, buffer: [canvas.width, canvas.height], batches };
  } finally {
    viewer.dispose();
  }
}

Object.assign(window, { measure });
