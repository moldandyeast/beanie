# Reproduce the Beanie checks

Run commands from the Beanie-source folder. Use Apple silicon macOS with Xcode selected, Node 22 or later, and a Playwright Chromium install. This run used Node 26.8.1 and Playwright 1.62.1. The compiled application has no Node dependency.

```sh
bash build.sh
node state.test.cjs
node mcp-test.cjs
npm install --no-save playwright@1.62.1
npx playwright install chromium
node tests/playtest.cjs
node tests/playtest.cjs --stories
bash tests/native.sh --stories
bash tests/native.sh --system
node read-handoff.mjs build/sample-review.html > build/system.json
bash tests/storage.sh
node tests/report.cjs
node read-handoff.mjs build/sample-review.html > build/review.json
```

- The browser suite loads production scripts in two Chromium pages. Its bridge stands in for native calls and uses small synthetic media. The shop fixture is served from memory.
- The system run exercises the two-page demo, shared styling, motion and toolbar layout. Read its HTML before the next test overwrites it.
- The storage suite generates a temporary Swift driver from main.swift. It uses the actual editor, shell, WebKit and capture code. It substitutes a project directory under build, a nonpersistent website store and a report destination. It runs a loopback-only HTTP fixture, takes snapshots, relaunches the test workspace, then checks recovery on a separate invalid file. It requires a graphical session. The sample HTML is written during this suite.
- The offline report suite checks media references, rendered controls and downloaded data. Its separate JSON export adds a media map to the HTML manifest.
- The MCP test compiles a separate server with an isolated storage path and communicates through stdin and stdout. It writes temporary files under the source folder.
- To repeat the optional public page checks, run `bash tests/native.sh --live`. This contacts example.com, www.w3.org and www.wikipedia.org. It tests a client-side style edit and undo. Site content, load time and availability can affect the outcome.

## 2.2 job scenarios

Run in order after the checks above. Native suites share the same build folder. Set BEANIE_REFERENCE to the unzipped 2.1 Resources/Studio folder before replaying the old UI. The inner browser uses the earlier sample HTML for a static shop backdrop. The outer driver uses isolated storage.

```sh
node tests/playtest.cjs --jobs
cp build/sample-review.html build/backdrop.html
export BEANIE_QA_ID="jobs-$(uuidgen)"
bash tests/native.sh --jobs
cp build/sample-review.html build/job-review.html
node tests/native.cjs --restart-job
build/driver
unset BEANIE_QA_ID
node tests/native.cjs --retest
BEANIE_REFERENCE=Resources/Studio BEANIE_EXAMPLE=build/backdrop.html node tests/self-server.cjs
node tests/native.cjs --self
BEANIE_REFERENCE="/path/to/2.1/Resources/Studio" BEANIE_EXAMPLE=build/backdrop.html node tests/self-server.cjs
cp build/sample-review.html build/dogfood22.html
node tests/handoff-jobs.cjs
```

To test just the two released HTML files, copy Beanie self-audit.html to build/dogfood22.html and Playtest example.html to build/job-review.html and run the final command. job-baseline.txt covers the five entry checks that could run against 2.1. The remaining job checks depend on the new interface.

## 2.3 feedback and retests

Run these from the source folder with Chromium installed as described above. Run native suites in sequence because they share the driver and sample report. The native round trip uses a fresh QA store and the included fictional shop.

```sh
node tests/playtest.cjs --iterate
bash tests/native.sh --roundtrip
cp build/sample-review.html build/compare23.html
node tests/comparison.cjs
node read-handoff.mjs build/compare23.html > build/comparison.json
```

The previous build failed five entry checks in iterate-baseline.txt. The new suite continues past those checks to edit a flag, repeat an older attempt and verify the exported scope. The comparison test can also read the shipped example copied to build/compare23.html. If changing Resources/Studio/style.css, regenerate the embedded report styles with node sync-style.cjs before building.

## Site styles in 2.4

Run native suites one at a time. Each uses the same generated driver and report location. Save the site file immediately after the site run.

```sh
node tests/playtest.cjs --jobs
node tests/playtest.cjs --iterate
node tests/playtest.cjs --site
bash tests/native.sh --system
bash tests/native.sh --site
cp build/sample-review.html build/site24.html
node tests/site-report.cjs
node read-handoff.mjs build/site24.html > build/site24.json
```

The optional command `bash tests/native.sh --live` loads public pages on example.com, www.w3.org and www.wikipedia.org over the network. The live checks depend on their current content. The site baseline records the five missing capabilities observed before this iteration. See results.txt for the latest run.

## Website walkthrough

Install WebKit with `npx playwright install webkit` in addition to Chromium. Run `node tests/showcase.cjs` to test the website in both browsers. This uses a temporary loopback web server. Pass `--public` to check GitHub Pages after deployment. The test verifies two-page editing, local overrides, export contents, tour controls and restoring visitor edits. It also checks the product screenshots, comparison slider and downloaded sample at desktop and phone sizes.

## Selector rules and region previews

Run `node tests/rules.mjs` for API serialization, browser rendering and rollback in Chromium and WebKit. Run `bash tests/regions.sh` for a paired, isolated native WebKit and stdio MCP session on Terrain. Both processes use temporary QA storage in build. The native driver writes the two cropped PNGs and checks sharing, undo, export coverage, navigation and proposal acceptance.
