import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./journeys",
  timeout: 90000,
  use: { baseURL: "http://127.0.0.1:8137" },
  webServer: [
    {
      command:
        process.platform === "win32"
          ? "..\\.venv\\Scripts\\python.exe ../backend/tests/browser_server.py"
          : "python ../backend/tests/browser_server.py",
      url: "http://127.0.0.1:8138/api/health",
      timeout: 60000,
    },
    {
      command:
        "node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 8137",
      env: { BACKEND_URL: "http://127.0.0.1:8138" },
      url: "http://127.0.0.1:8137/login",
      timeout: 120000,
    },
  ],
});
