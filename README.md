# Beanie

**A macOS browser for design reviews and playtests.** Open a website, pin feedback to the element that caused confusion and try a fix on the live page. Beanie records what changed so a developer or coding agent can find the same element and implement the fix.

[Try the interactive demo](https://moldandyeast.github.io/beanie/#demo) · [Open a sample review](https://moldandyeast.github.io/beanie/terrain.html) · [Build for Mac](#build-on-macos)

[![Beanie editing the shop button on Terrain. The inspector shows the tester’s original question alongside the new label.](docs/images/design.jpg)](https://moldandyeast.github.io/beanie/)

## What it does

| Feature | How it works |
| --- | --- |
| [Playtests](https://moldandyeast.github.io/beanie/#playtest) | Set a task, record page visits, mark a hesitation and compare a second attempt. Capture screens on a flow canvas. |
| [Comments and voice](https://moldandyeast.github.io/beanie/#feedback) | Click an element to attach a note or voice recording. Keep the comment linked to the proposed fix. |
| [Visual editing](https://moldandyeast.github.io/beanie/#design) | Change copy, typography, spacing and layout. Draw new elements on the canvas and compare the result at different widths. |
| [Design system](https://moldandyeast.github.io/beanie/#system) | Explore sampled colors, type, CSS variables, components and motion. Apply a style to one page or matching elements across the site. |
| [HTML review](https://moldandyeast.github.io/beanie/#review) | Save an offline file with feedback, captured comparisons and structured changes. Choose a project, playtest or site-wide review. |
| [Coding agents](https://moldandyeast.github.io/beanie/#agents) | Extract JSON from a review or connect a local MCP client to read findings, reply and update their status. |

## Try a change in JavaScript

Paste this into **System → Selector rules** on Terrain home.

```js
$('.shop').text('Shop trail gear').css({ backgroundColor: '#caff75', borderRadius: 3 })
```

With region sharing enabled, a paired agent can request a PNG of the button, try the same change temporarily and compare the result. The designer chooses which proposal to keep. See the [JavaScript API and agent example](API.md).

## A review from start to finish

1. **Observe.** Ask someone to find a rain jacket on Terrain. They pause at “Shop the drop.” Mark **Stuck** and pin their question to the button.
2. **Try a fix.** Open the finding and change the label to “Shop trail gear.” Retest the task to see whether the new wording helps.
3. **Choose the scope.** Share the button’s fill and corners with its matching component on the collection page. Keep “Back to home” on the return link.
4. **Hand it off.** Capture a comparison and save the review. An engineer can see what the tester saw, why the label changed and which styles should carry across pages.

The [web demo](https://moldandyeast.github.io/beanie/) lets you try this on a two-page shop. Its canvas uses WebGPU when available and Canvas 2D otherwise. The Mac app adds browsing on your own sites, voice notes, flow capture, full reports and the agent connection.

## Build on macOS

Use an Apple silicon Mac with macOS 13 or later and Xcode selected. The app builds from source with a local ad hoc signature. It runs without a Node installation or cloud account.

```sh
git clone https://github.com/moldandyeast/beanie.git
cd beanie
bash build.sh
open build/Beanie.app
```

Open the included Terrain shop or press **⌘L** to enter a website. **⌘1** browses, **⌘2** edits, **⌘3** comments and **⌘4** opens System. If an older build is open, save the draft and quit it first. Versions share local project storage.

## What a developer receives

The [desktop example](https://moldandyeast.github.io/beanie/terrain.html) contains two pages with draggable comparisons. Its embedded `beanie-manifest` JSON records the page, selector, original values and proposed edits. For example, the shared shop button has the following proposed styles.

```json
{
  "selector": "div[role=\"button\"].shop",
  "set": {
    "background-color": "#242318",
    "color": "#fff4de",
    "border-radius": "8px"
  }
}
```

To inspect the complete example with Node 22 or later, run the bundled reader. It extracts the manifest without executing the report.

```sh
node read-handoff.mjs docs/terrain.html > review.json
```

For a live connection, choose **Share → Other formats & coding agents → Connect an agent** in the Mac app. The [connection guide](Guide.md#give-the-review-to-a-coding-agent) covers configuration and data access.

## Scope and privacy

Edits stay in your local preview. Browsing can still submit real forms. Beanie infers component families from the pages you visit. Verify selectors in the codebase, especially on dynamic pages. Embedded frames and closed shadow trees can limit selection.

Inspect URLs, page text, screenshots and recordings before sharing. A connected coding client may forward data to a remote model.

[User guide](Guide.md) · [Research](Audit.md) · [Tests](tests/README.md) · [Demo assets](Visual%20assets.md) · [Icon credits](Resources/Lucide-LICENSE.txt) · [Inter license](docs/fonts/Inter-LICENSE.txt)
