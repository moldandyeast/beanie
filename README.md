<div align="center">
  <img src="docs/images/beanie.svg" alt="" width="58">
  <h1>Beanie</h1>
  <p><strong>A browser for design reviews and live playtests.</strong></p>
  <p>See where people hesitate, try a fix on the actual page and hand an engineer the exact change.</p>
  <p><a href="https://moldandyeast.github.io/beanie/"><b>Tour Beanie ↗</b></a> &nbsp; · &nbsp; <a href="https://moldandyeast.github.io/beanie/terrain.html">Open an interactive review</a> &nbsp; · &nbsp; <a href="#build-on-macos">Build on macOS</a></p>
</div>

[![A finding about an unclear link alongside the selected Shop trail gear button and its typography controls](docs/images/design.jpg)](docs/images/design.jpg)

## Start with a moment of doubt

A tester wants a rain jacket. They pause at **Shop the drop**. Does it lead to all the trail gear or just new releases?

Press **Stuck** to mark the moment, then pin a note to the link. The playtest keeps the task, page visits and feedback together. Choose **Try fix** to edit the label in place. Run the same task again and compare what happened.

[![Beanie playtest showing a hesitation and a pinned note on the shop link](docs/images/playtest.jpg)](docs/images/playtest.jpg)

## Take one fix across the site

Open **System** with ⌘4. Pick a button on the live page to see where its style appears. Move just the color and corners into the shared component. The return link on the next page keeps its own copy.

[![Beanie System showing site typography, corners, tint and the component library](docs/images/system.jpg)](docs/images/system.jpg)

The wand in the address bar toggles shared styles. Individual edits remain visible. Use **Before** to see the original page. Changes stay local to the project and apply to matching elements on the same origin.

## Send one file

Capture a comparison on each page. Choose **Share** in System to save a self-contained HTML review. A teammate can open it offline, drag each divider and download the developer brief or structured JSON. The report includes observed values, proposed styles, selectors and matching pages.

[![The collection page inherits the redesigned button, typography and color palette](docs/images/collection.jpg)](https://moldandyeast.github.io/beanie/terrain.html)

[**Try the two-page review ↗**](https://moldandyeast.github.io/beanie/terrain.html) · [Read the handoff format](Guide.md#give-the-review-to-a-coding-agent)

## Build on macOS

Use an Apple silicon Mac with macOS 13 or later and Xcode selected. The local build is ad hoc signed. The app runs without Node or a cloud account.

```sh
git clone https://github.com/moldandyeast/beanie.git
cd beanie
bash build.sh
open build/Beanie.app
```

Try the included fictional Terrain shop, or press ⌘L to enter a website. ⌘1 browses, ⌘2 edits, ⌘3 comments and ⌘4 opens System. If you have an older build open, save your draft and quit it first. Versions share local project storage.

<details>
<summary><b>Inside the app</b></summary>

- [Swift shell](main.swift) hosts the website and editor in WebKit. [The editor](Resources/Studio/editor.js) runs in a dedicated content world in the main document.
- [Site styles](Resources/Studio/site.js) and [the library](Resources/Studio/library.js) connect rendered styles to scoped proposals. [The state reducer](Resources/Studio/state.js) groups changes for undo.
- [Site reports](Resources/Studio/site-report.js) package the evidence. Run <code>node read-handoff.mjs docs/terrain.html</code> to inspect the sample data.
- [The optional MCP bridge](mcp.swift) lets a compatible local client read feedback, reply and update status. Review the [connection and data notes](Guide.md#give-the-review-to-a-coding-agent) before linking a client.

</details>

## Boundaries

Beanie infers components from rendered pages. Inspect matches before applying a change. Embedded frames, closed shadow trees and unseen states can limit coverage. Browsing can submit real forms. Check screenshots, URLs, voice notes and page content for sensitive information before sharing.

[User guide](Guide.md) · [Design research and verification](Audit.md) · [Reproduce the tests](tests/README.md) · [Test results](tests/results.txt) · [Demo assets](Visual%20assets.md) · [Lucide credits](Resources/Lucide-LICENSE.txt)
