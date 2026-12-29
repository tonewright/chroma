const MAX_MESSAGE = 160;

export function diagnostic(code, error, hardware) {
  const text = error instanceof Error ? error.message.trim() : "Render failed.";
  if (text.startsWith("browserType.launch:")) {
    if (/missing dependencies|error while loading shared libraries|cannot open shared object file/i.test(text)) {
      return { code: "BROWSER_DEPENDENCIES_MISSING", message: "Run npx playwright-core install-deps chromium." };
    }
    if (/executable doesn't exist/i.test(text)) {
      const browser = hardware ? "chromium" : "chromium-headless-shell";
      return { code: "BROWSER_MISSING", message: "Run npx playwright-core install " + browser + "." };
    }
    return { code: "BROWSER_LAUNCH_FAILED", message: "Chromium could not start." };
  }

  const line = text.split(/[\r\n]/, 1)[0];
  const comparison = error?.code === "ERR_ASSERTION" && Number.isFinite(error.actual) && Number.isFinite(error.expected);
  const detail = comparison ? " (expected " + error.expected + ", got " + error.actual + ")" : "";
  return { code: code + "_FAILED", message: (line + detail).slice(0, MAX_MESSAGE) };
}
