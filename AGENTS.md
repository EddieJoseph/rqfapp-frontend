# AGENTS.md

Qualitool is the React frontend for assessing participants of Scout (Pfadi) training courses. The backend (Spring Boot) lives in `../rqfapp-backend` and has its own `AGENTS.md` with the domain glossary (Leitperson, Teilnehmende, Kriterium, Ausbildungseinheit, ...). This repository has no roles or permissions of its own: every logged-in leader can do everything.

## Project facts

- Vite (`vite.config.mjs`, base path `/app/`, output `build/`), React 16, Redux, React Router v5, Materialize. Files with JSX use the `.jsx` extension. Sources are in `src/` (`actions/`, `components/`, `reducers/`). Live updates are done by polling the backend every 5 seconds (no WebSocket).
- The backend URL and the Pocket ID client follow the Vite mode and are set in `src/config.js`, not edited by hand: `npm start` uses `http://localhost:8082/` with the client `rqfapp-dev`, the production build uses `https://rqfapp.ch/api/` with the client `rqfapp`. The local backend needs `OIDC_CLIENT_ID=64cd28f0-9231-47bc-a0a8-ded672d8fd31`. The dev server port 3000 is strict, because the redirect URI is registered for it.
- The backend JSON uses German or odd field names (`positiv`, `negativ`, `stared`, ...) and wraps polled data in `Versionized<E>` (`data` and `versionNr`). Keep them as they are. If you need to know the exact shape, read the controllers and DTOs in `../rqfapp-backend/src/main/java/` or, with the backend running in its `dev` profile, `http://localhost:8082/v3/api-docs`.
- `../rqfapp-backend` is **read-only** for you. Cross-repo changes (a renamed field, a new endpoint) are made in each repository in its own session. Say what has to change on the other side.
- Node 26 is used in the Docker build. There are currently no tests in `src/`.
- Release and CI details (image, GHCR, lockfile rules) are in `README.md`.

## Commands

- Dev server: `npm start` (`http://localhost:3000/app/`, no browser is opened). It never exits, so start it as a background shell command. If port 3000 is taken, Vite uses the next free port.
- Preview of the production build: `npm run preview` (never exits either).
- Production build: `npm run build` (writes `build/`, gitignored).
- Tests: `npm test` (Vitest, `vitest run --passWithNoTests`). It runs once and exits. Test files are `*.test.js(x)` or `*.spec.js(x)`; there are none yet.
- Lint: `npx --no-install eslint src` (ESLint 9, config in `eslint.config.mjs`). Rules the current code violates are warnings, so it exits with 0.
- Lockfile check, same as CI: `npm ci --dry-run`. It changes nothing.
- Image build, same as CI: `docker build -t qualitool-frontend:test .` (runs `npm ci` and `npm run build` inside the image).
- Never run `npm run eject`. It is denied.

## Working as an agent: tools, commands, tmp

Shell commands are matched against the rules in `opencode.jsonc` (project) and the global config. Every call that doesn't match an allow rule interrupts the user, so choose in this order:

1. **Built-in tools.** Use `read`, `glob`, `grep`, `edit` and `write` for all file access, in this repository and in `../rqfapp-backend`. Don't use `Get-Content`, `Set-Content`, `Out-File`, `[IO.File]::...` or `-replace` rewrites for this. If a multi-line `oldString` doesn't match, use a single-line anchor or `write` the whole file. Don't switch to PowerShell string rewrites.
2. **Allowed commands** (listed below, no approval needed).
3. **Anything else** only when 1 and 2 can't do the job. Say why in the same message. Never wrap a command to get around a rule (`powershell -Command`, `cmd /c`, `npm exec`, a helper script that runs it, and so on).

How to call commands so they match:

- One purpose per call. The call is split into its parts and the strictest part wins, so one asking command in a chain makes the whole call ask. Don't mix an allowed and an asking command.
- Write scratch output into `tmp/<topic>/` with forward slashes (`npm run build > tmp/my-change/build.log 2>&1`). Don't use `$env:TEMP` or other folders outside the repository; paths outside the project ask.
- Start scripts with `./scripts/...` (forward slash, relative path).
- Delete, copy and move files only with `./scripts/fs.ps1 rm|cp|mv <./path>...` (`-Recurse`, `-Force`). Paths must start with `./` and stay in the project. The script refuses `.git`, `.github`, `.opencode`, `scripts`, `node_modules`, `opencode.json*`, `package.json`, `package-lock.json`, `.npmrc`, `.eslintrc*`, `.babelrc*`, `babel.config.*`, `vite.config.*`, `eslint.config.*`, `.env*` and key files. These are the same files that `opencode.jsonc` protects with an edit prompt. Keep the list (`$protectedFolders` / `$protectedNames` in the script) and the rules in sync.
- Reduce output with `Select-String` or `Select-Object -First/-Last n`. `Where-Object` and `ForEach-Object` aren't allowed, so avoid them.
- Use `npx --no-install eslint ...`. Plain `npx eslint` asks, because it may download a package.

Allowed without approval (project `opencode.jsonc` plus global config; if you change one, update this list):

| Area | Commands |
| --- | --- |
| OpenSpec | `openspec list`, `status`, `instructions`, `show`, `validate`, `schemas`, `view` (`new`, `archive` and `init` ask) |
| npm scripts | `npm test ...`, `npm run test ...`, `npm run build ...`, `npm start ...`, `npm run start ...`, `npm run` (lists scripts). These ask: `--script-shell`, `--node-options`, `--prefix`, `--userconfig`, `--globalconfig`. `npm run eject`, `publish`, `unpublish`, `token`, `login` and `adduser` are denied |
| npm, read-only | `npm ls`, `list`, `explain`, `why`, `outdated`, `view`, `info`, `audit` (not `fix`), `pkg get`, `npm ci --dry-run`, `node -v`, `npm -v`, `npx --version` |
| Dependencies | `npm install`, `i`, `ci`, `update` and `uninstall` ask. Say which package and why |
| ESLint | `npx --no-install eslint ...`. These ask: `-c`/`--config`, `-f`/`--format`, `-o`/`--output-file`, `--rulesdir`, `--parser`, `--init`, `--cache-location`, `--resolve-plugins-relative-to` |
| Git, read-only | `status`, `diff`, `log`, `show`, `blame`, `grep`, `ls-files`, `rev-parse`, `check-ignore`, `describe`, `branch --list`, `tag -l`, `stash list`, `remote -v` |
| Git, local changes | `add`, `commit`, `switch`, `checkout -b`, `branch`, `stash`, `mv`, `rm`, `merge`, `cherry-pick`, `revert`, `reset`, `fetch`, `pull --ff-only`, `tag`. These ask: `reset --hard/--merge/--keep`, `branch -D/-f/-m`, `commit --no-verify`, `add -f`, `rm -f`, `fetch --prune`, `fetch --upload-pack`, `switch -f/-C`, `stash drop/clear`. `git push` always asks and force-push is denied |
| Docker | `docker --version`, `image ls`, `images`, and `docker build [options] .` (the project as context). These ask: `--output`/`-o`, `--push`, `--secret`, `--ssh`, `--network`, `--allow`, `--build-arg`, `--build-context`, `-f`/`--file`, any path containing `..`. `docker run`, `rm`, `push` and `compose` ask |
| Local app | `curl`/`curl.exe [-s] [-i] [-m <s>] [-H ...] http://localhost:<port>/...` and `Invoke-WebRequest`/`Invoke-RestMethod [-Uri] http://localhost:<port>/...`. Only GET to a single localhost URL. Another method, a body, an upload, an output file, a second URL or a proxy asks. `Get-Process`, `Get-NetTCPConnection`, `netstat`, `tasklist` |
| Read-only PowerShell | `Get-Content`, `Get-ChildItem`, `ls`, `Select-String`, `Test-Path`, `Resolve-Path`, `Get-Item`, `Get-Command`, `Select-Object`, `Sort-Object`, `Group-Object`, `Measure-Object`, `Compare-Object`, `ConvertFrom-Json`, `ConvertTo-Json`, `Format-Table`, `Out-String`, `Start-Sleep` (only inside the project; paths outside ask) |
| Project scripts | `./scripts/fs.ps1 rm\|cp\|mv` |
| Web | `webfetch` of the official docs for React, React Router v5, Redux, Materialize, react-select, Jest, MDN, Node, npm, ESLint, webpack, Babel, Testing Library, caniuse and Docker. Other sites ask. `websearch` is allowed |
| Backend repo | `read` of everything in `../rqfapp-backend` except secrets: `personaldata.sql`, `cert/`, `static/`, `*.env`, `qualitool.conf`, `application-local.yml`, `application-dev.yml`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.cer` ask |

Still asking on purpose: `npm install`/`ci`/`update`, `npx` without `--no-install`, `Stop-Process`, `Start-Process`, `docker run`, `git push`, anything outside the project, and edits of `package.json`, `package-lock.json`, `.npmrc`, `node_modules/`, `.eslintrc*`, `.babelrc*`, `babel.config.*`, `vite.config.*`, `eslint.config.*`, `.github/workflows/`, `scripts/` and `opencode.jsonc`.

### tmp/ scratch folder

- `tmp/` is for scratch files of agents: logs, test output, build logs, drafts. It is in `.gitignore` and `.dockerignore`. Its content is never committed and never part of an image.
- Agents can read and write everything in `tmp/` without approval (except secrets such as `.env` and key files).
- Put your files in a subfolder named after the OpenSpec change or the topic (`tmp/login-fix/`). Don't put files directly into `tmp/`.
- When the change or topic is finished, remove your own subfolder: `./scripts/fs.ps1 rm ./tmp/<topic> -Recurse`. Don't remove `tmp/` itself or other folders. Remove it before archiving the OpenSpec change.
- Never force-add `tmp/` files to git (`git add -f`).
- Never put real personal data or secrets into `tmp/`.

## Conventions

- Commit messages are short English sentences in the past tense, for example "Fixed login by removing data in header".
- Don't add dependencies without asking. `package.json` and `package-lock.json` must stay in sync (`npm ci` fails otherwise, in CI as well).
- OpenSpec is set up in `openspec/` (schema `spec-driven`). Use the OpenSpec skills for larger changes.
