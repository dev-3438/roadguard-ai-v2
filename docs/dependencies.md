# Verified dependency inventory

Direct versions are pinned. Frontend transitive resolution is preserved in `frontend/package-lock.json`. `backend/requirements-lock.txt` captures the complete verified Python runtime + test environment.

## Frontend runtime

| Package | Installed version |
| --- | --- |
| `axios` | `1.21.1` |
| `leaflet` | `1.9.4` |
| `lucide-react` | `0.468.0` |
| `react` | `19.3.1` |
| `react-dom` | `19.3.1` |
| `react-leaflet` | `5.0.0` |
| `react-router-dom` | `7.18.7` |
| `recharts` | `3.11.1` |

## Frontend development / types

| Package | Installed version |
| --- | --- |
| `@tailwindcss/vite` | `4.3.5` |
| `@types/leaflet` | `1.9.23` |
| `@types/node` | `22.20.7` |
| `@types/react` | `19.3.3` |
| `@types/react-dom` | `19.3.0` |
| `@vitejs/plugin-react` | `5.2.0` |
| `tailwindcss` | `4.3.5` |
| `typescript` | `5.9.3` |
| `vite` | `7.3.8` |

## Python — runtime and optional test environment

Phase 4/5 keeps all existing pinned runtime packages and adds **mongomock 4.3.0 only to requirements-dev.txt** for explicitly mocked database/GridFS tests, with its transitive sentinels/pytz dependencies. It is never imported by application code and is not an Atlas fallback. MongoDB GridFS is included in PyMongo; no new runtime storage SDK was needed. No new npm runtime/development dependency or lockfile change was required. Transient Prettier 3.6.2 formatting and external browser QA packages are not application dependencies.

The full verified Linux Python 3.13 runtime + test environment is captured in `backend/requirements-lock.txt`. Install matching torch 2.9.1+cpu / torchvision 0.24.1+cpu wheels first from https://download.pytorch.org/whl/cpu, then direct requirements. The CPU local-version pins in the capture are platform-specific, not a universal lockfile. Direct requirements accept those CPU wheels; installing from PyPI alone can fetch unnecessary CUDA packages. Other platforms were not tested.

Ultralytics/model publisher declare AGPL-3.0; review deployment obligations. Safetensors loading remains hash-pinned and does not execute pickle or remote code. Pinning/pip check are reproducibility checks, not production security certification. Optional browser checks used external @playwright/test 1.65.1/Chromium and @axe-core/playwright 4.13.0, outside application dependencies.

| Package | Installed version |
| --- | --- |
| `annotated-doc` | `0.0.7` |
| `annotated-types` | `0.8.0` |
| `anyio` | `4.16.0` |
| `certifi` | `2026.11.20` |
| `charset-normalizer` | `3.5.3` |
| `click` | `8.5.1` |
| `contourpy` | `1.4.0` |
| `cycler` | `0.12.1` |
| `dnspython` | `2.9.2` |
| `fastapi` | `0.165.0` |
| `filelock` | `4.2.4` |
| `fonttools` | `4.69.1` |
| `fsspec` | `2026.9.0` |
| `h11` | `0.16.0` |
| `httpcore` | `1.0.9` |
| `httpx` | `0.29.0` |
| `idna` | `3.20` |
| `Jinja2` | `3.1.6` |
| `kiwisolver` | `1.5.1` |
| `MarkupSafe` | `3.0.3` |
| `matplotlib` | `3.11.2` |
| `mongomock` | `4.3.0` |
| `mpmath` | `1.3.0` |
| `networkx` | `3.7` |
| `numpy` | `2.5.4` |
| `nvidia-ml-py` | `13.615.71` |
| `opencv-python` | `5.1.0.95` |
| `opentelemetry-api` | `1.45.2` |
| `packaging` | `26.4` |
| `pi_heif` | `1.4.0` |
| `pillow` | `12.2.0` |
| `pip` | `26.2.2` |
| `polars` | `2.2.0` |
| `polars-runtime-32` | `2.2.0` |
| `psutil` | `7.2.2` |
| `pydantic` | `2.14.4` |
| `pydantic_core` | `2.50.5` |
| `pymongo` | `4.20.2` |
| `pyparsing` | `3.3.3` |
| `python-dateutil` | `4.0.0` |
| `python-dotenv` | `1.2.4` |
| `python-multipart` | `0.0.22` |
| `pytz` | `2026.6` |
| `requests` | `2.34.2` |
| `safetensors` | `0.7.0` |
| `sentinels` | `1.1.1` |
| `setuptools` | `78.1.0` |
| `starlette` | `1.10.0` |
| `sympy` | `1.14.0` |
| `torch` | `2.9.1+cpu` |
| `torchvision` | `0.24.1+cpu` |
| `typing_extensions` | `4.16.0` |
| `typing-inspection` | `0.4.5` |
| `tzdata` | `2026.6` |
| `ultralytics` | `8.4.220` |
| `ultralytics-platform` | `0.1.121` |
| `ultralytics-thop` | `2.2.5` |
| `urllib3` | `2.8.0` |
| `uvicorn` | `0.54.0` |

## Frontend transitive packages actually installed

The table excludes direct packages listed above and platform-specific optional packages recorded in the lockfile but not installed on this Linux host. Multiple installed versions are listed independently.

| Package | Installed version |
| --- | --- |
| `@babel/code-frame` | `7.29.7` |
| `@babel/compat-data` | `7.29.7` |
| `@babel/core` | `7.29.13` |
| `@babel/generator` | `7.29.15` |
| `@babel/helper-compilation-targets` | `7.29.13` |
| `@babel/helper-globals` | `7.29.7` |
| `@babel/helper-module-imports` | `7.29.7` |
| `@babel/helper-module-transforms` | `7.29.14` |
| `@babel/helper-plugin-utils` | `7.29.7` |
| `@babel/helper-string-parser` | `7.29.15` |
| `@babel/helper-validator-identifier` | `7.29.7` |
| `@babel/helper-validator-option` | `7.29.7` |
| `@babel/helpers` | `7.29.15` |
| `@babel/parser` | `7.29.15` |
| `@babel/plugin-transform-react-jsx-self` | `7.29.7` |
| `@babel/plugin-transform-react-jsx-source` | `7.29.7` |
| `@babel/template` | `7.29.7` |
| `@babel/traverse` | `7.29.15` |
| `@babel/types` | `7.29.15` |
| `@emnapi/core` | `1.11.3` |
| `@emnapi/runtime` | `1.11.3` |
| `@emnapi/wasi-threads` | `1.2.3` |
| `@esbuild/linux-x64` | `0.28.2` |
| `@jridgewell/gen-mapping` | `0.3.13` |
| `@jridgewell/remapping` | `2.3.5` |
| `@jridgewell/resolve-uri` | `3.1.3` |
| `@jridgewell/sourcemap-codec` | `1.6.0` |
| `@jridgewell/trace-mapping` | `0.3.31` |
| `@napi-rs/wasm-runtime` | `1.2.2` |
| `@react-leaflet/core` | `3.0.0` |
| `@reduxjs/toolkit` | `2.15.0` |
| `@rolldown/pluginutils` | `1.0.0-rc.3` |
| `@rollup/rollup-linux-x64-gnu` | `4.68.8` |
| `@rollup/rollup-linux-x64-musl` | `4.68.8` |
| `@standard-schema/spec` | `1.1.0` |
| `@standard-schema/utils` | `0.3.0` |
| `@tailwindcss/node` | `4.3.5` |
| `@tailwindcss/oxide` | `4.3.5` |
| `@tailwindcss/oxide-linux-x64-gnu` | `4.3.5` |
| `@tailwindcss/oxide-linux-x64-musl` | `4.3.5` |
| `@tailwindcss/oxide-wasm32-wasi` | `4.3.5` |
| `@tybys/wasm-util` | `0.10.3` |
| `@types/babel__core` | `7.20.5` |
| `@types/babel__generator` | `7.27.0` |
| `@types/babel__template` | `7.4.4` |
| `@types/babel__traverse` | `7.28.0` |
| `@types/d3-array` | `3.2.2` |
| `@types/d3-color` | `3.1.3` |
| `@types/d3-ease` | `3.0.2` |
| `@types/d3-interpolate` | `3.0.4` |
| `@types/d3-path` | `3.1.1` |
| `@types/d3-scale` | `4.0.9` |
| `@types/d3-shape` | `3.2.0` |
| `@types/d3-time` | `3.0.4` |
| `@types/d3-timer` | `3.0.2` |
| `@types/estree` | `1.0.11` |
| `@types/geojson` | `7946.0.16` |
| `@types/use-sync-external-store` | `0.0.6` |
| `agent-base` | `6.0.2` |
| `asynckit` | `0.4.0` |
| `baseline-browser-mapping` | `2.11.40` |
| `browserslist` | `4.29.6` |
| `call-bind-apply-helpers` | `1.0.2` |
| `caniuse-lite` | `1.0.30001828` |
| `clsx` | `2.1.1` |
| `combined-stream` | `1.0.8` |
| `convert-source-map` | `2.0.0` |
| `cookie` | `1.1.1` |
| `csstype` | `3.2.4` |
| `d3-array` | `3.2.5` |
| `d3-color` | `3.1.1` |
| `d3-ease` | `3.0.2` |
| `d3-format` | `3.1.3` |
| `d3-interpolate` | `3.0.2` |
| `d3-path` | `3.1.1` |
| `d3-scale` | `4.0.3` |
| `d3-shape` | `3.2.1` |
| `d3-time` | `3.1.1` |
| `d3-time-format` | `4.1.1` |
| `d3-timer` | `3.0.2` |
| `debug` | `4.4.3` |
| `decimal.js-light` | `2.5.1` |
| `delayed-stream` | `1.0.0` |
| `detect-libc` | `2.1.2` |
| `dunder-proto` | `1.0.1` |
| `electron-to-chromium` | `1.5.495` |
| `enhanced-resolve` | `5.27.0` |
| `es-define-property` | `1.0.1` |
| `es-errors` | `1.3.0` |
| `es-object-atoms` | `1.1.2` |
| `es-set-tostringtag` | `2.1.0` |
| `es-toolkit` | `1.53.2` |
| `esbuild` | `0.28.2` |
| `escalade` | `3.2.0` |
| `eventemitter3` | `5.0.4` |
| `fdir` | `6.5.0` |
| `follow-redirects` | `1.16.3` |
| `form-data` | `4.0.6` |
| `function-bind` | `1.1.2` |
| `gensync` | `1.0.0-beta.2` |
| `get-intrinsic` | `1.3.0` |
| `get-proto` | `1.0.1` |
| `gopd` | `1.2.0` |
| `graceful-fs` | `4.2.12` |
| `has-symbols` | `1.1.0` |
| `has-tostringtag` | `1.0.2` |
| `hasown` | `2.0.4` |
| `https-proxy-agent` | `5.0.1` |
| `immer` | `11.2.13` |
| `internmap` | `2.0.3` |
| `jiti` | `2.7.0` |
| `js-tokens` | `4.0.0` |
| `jsesc` | `3.1.0` |
| `json5` | `2.2.3` |
| `lightningcss` | `1.33.0` |
| `lightningcss-linux-x64-gnu` | `1.33.0` |
| `lightningcss-linux-x64-musl` | `1.33.0` |
| `lru-cache` | `5.1.1` |
| `magic-string` | `1.4.5` |
| `math-intrinsics` | `1.1.0` |
| `mime-db` | `1.52.0` |
| `mime-types` | `2.1.35` |
| `ms` | `2.1.3` |
| `nanoid` | `3.3.20` |
| `node-releases` | `2.0.66` |
| `picocolors` | `1.1.1` |
| `picomatch` | `4.0.7` |
| `postcss` | `8.5.33` |
| `proxy-from-env` | `2.1.0` |
| `react-is` | `19.3.1` |
| `react-redux` | `9.3.1` |
| `react-refresh` | `0.18.0` |
| `react-router` | `7.18.7` |
| `redux` | `5.0.1` |
| `redux-thunk` | `3.1.0` |
| `reselect` | `5.2.0` |
| `rollup` | `4.68.8` |
| `scheduler` | `0.28.0` |
| `semver` | `6.3.2` |
| `set-cookie-parser` | `2.7.3` |
| `source-map-js` | `1.2.4` |
| `tapable` | `2.3.4` |
| `tiny-invariant` | `1.3.3` |
| `tinyglobby` | `0.2.17` |
| `tslib` | `2.8.1` |
| `undici-types` | `6.21.0` |
| `update-browserslist-db` | `1.4.0` |
| `use-sync-external-store` | `1.7.0` |
| `victory-vendor` | `37.4.1` |
| `yallist` | `3.1.1` |

## Explicitly not installed for the application

Phase 3 includes Ultralytics/YOLO/PyTorch; no authentication SDK, hosted map SDK, database server, or cloud service integration was added. Temporary browser verification tools (Playwright, Chromium, axe-core, and their OS support libraries) were kept outside the repository. Prettier was run transiently to format the frontend, not added as an application dependency.

## Phase 2 usage

No npm or Python package versions were changed or added for Phase 2. Recharts, Leaflet and React Leaflet are now used by the implemented frontend. Maps request public OpenStreetMap tiles at runtime (with visible attribution); no map SDK or key was added. Inter is self-hosted as an asset in `frontend/public/fonts`, with its OFL license. Frontend unit tests use Node’s built-in test runner and the existing TypeScript compiler.

## Phase 4/5 usage

PyMongo/GridFS now back report storage and database aggregations; actual Atlas verification is blocked until private credentials/test database are configured. Python direct runtime requirements and all npm package versions remain unchanged from Phase 3. See `requirements-dev.txt` for the sole added test dependency and [current verification](phase45-verification.md) for the real/mocked distinction.
