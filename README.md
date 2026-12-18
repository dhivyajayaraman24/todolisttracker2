# todolisttracker2

Local preview scaffold for the To-Do List Tracker. FastAPI exposes the health
contract and serves the compiled React app from `frontend/dist`.

## Install and Build the Frontend

```sh
cd frontend
npm install
npm run build
```

For Vite development preview, run:

```sh
cd frontend
npm run dev
```

## Start the Loopback FastAPI Host

```sh
cd backend
pip install -r requirements.txt
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000` in Chromium or iOS Simulator Safari. Use the same
loopback origin for mobile checks and smoke-test reachability before continuing.
Do not widen the bind address for Simulator troubleshooting.

Health checks are available at `GET /health` and `GET /api/health`, returning
`{"status":"ok"}`. Health only confirms the FastAPI process can answer; it does
not verify the React UI or browser Web Storage, and the app does not poll it.

If `/` reports that the React build is missing, rerun the frontend install and
build commands above before retrying the built-app smoke check.
