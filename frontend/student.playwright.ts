import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./journeys",
  timeout: 60000,
  use: { baseURL: "http://127.0.0.1:8137" },
  webServer: {
    command:
      process.platform === "win32"
        ? "..\\.venv\\Scripts\\python.exe ../backend/tests/browser_server.py"
        : "python ../backend/tests/browser_server.py",
    url: "http://127.0.0.1:8137/api/health",
    timeout: 60000,
  },
});
