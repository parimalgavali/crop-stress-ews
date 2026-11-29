import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
    testDir: './e2e-local', workers: 1,
    use: { baseURL: 'http://localhost:4174', serviceWorkers: 'allow', ...devices['Desktop Chrome'] },
    webServer: [
        { command: 'WORKSPACE_DB=/tmp/cropews-local-learning-e2e.sqlite ../.venv/bin/uvicorn cropews.local_workspace:app --app-dir ../src --host 127.0.0.1 --port 8001', url: 'http://127.0.0.1:8001/openapi.json' },
        { command: 'VITE_LOCAL_WORKSPACE=1 VITE_STATIC_DEMO=1 npm run build && npm run preview -- --port 4174', port: 4174 },
    ],
});
