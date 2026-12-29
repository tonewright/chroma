import type { Frame } from "@tonewright/scena";

type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };
const QUERY_TIMEOUT_MS = 15_000;
const POLL_MS = 4;

function nextRefresh(): Promise<number> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cancelAnimationFrame(frame);
      reject(Error("Animation frame timed out."));
    }, QUERY_TIMEOUT_MS);
    const frame = requestAnimationFrame(now => {
      clearTimeout(timeout);
      resolve(now);
    });
  });
}

/** Durations in milliseconds. Each batch uses a separate GPU query per frame. */
export async function time(gl: WebGL2RenderingContext, frames: readonly Frame[], draw: (frame: Frame) => void, interactive: boolean) {
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2") as Timer | null;
  if (!timer) throw Error("GPU timer queries unavailable.");
  const queries: WebGLQuery[] = [];
  try {
    for (let i = 0; i < frames.length; i++) {
      const query = gl.createQuery();
      if (!query) throw Error("Cannot allocate GPU timer.");
      queries.push(query);
    }
    // Discard any interruption that predates the batch.
    gl.getParameter(timer.GPU_DISJOINT_EXT);
    const intervals: number[] = [];
    let last: number | undefined;
    let submitted = 0;
    for (let i = 0; i < frames.length; i++) {
      if (interactive) {
        const now = await nextRefresh();
        if (last !== undefined) intervals.push(now - last);
        last = now;
      }
      const start = performance.now();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, queries[i]);
      try {
        draw(frames[i]);
      } finally {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        submitted += performance.now() - start;
      }
    }
    const submitMs = submitted / frames.length;
    gl.flush();
    const deadline = performance.now() + QUERY_TIMEOUT_MS;
    while (!queries.every(q => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) {
      if (gl.isContextLost() || performance.now() > deadline) throw Error("GPU timer interrupted.");
      await new Promise(resolve => setTimeout(resolve, POLL_MS));
    }
    if (gl.getParameter(timer.GPU_DISJOINT_EXT)) throw Error("GPU clock interrupted. Repeat the measurement.");
    const gpuMs = queries.map(q => gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    if (gpuMs.some(ms => !Number.isFinite(ms) || ms < 0)) throw Error("Invalid GPU duration.");
    return { submitMs, gpuMs, refreshMs: interactive ? intervals : undefined };
  } finally {
    for (const query of queries) gl.deleteQuery(query);
  }
}
