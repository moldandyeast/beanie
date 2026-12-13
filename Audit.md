# Beanie 2.4 · From a local fix to a shared decision

## What Arc did

Arc introduced Boosts on July 7, 2022. They let people change a site’s appearance and behavior with CSS and JavaScript. Arc put creation inside the browser, reachable from the sidebar or the command bar. See [Arc’s release notes](https://start.arc.net/release-notes) and [the original introduction](https://start.arc.net/paint-the-internet).

The useful interaction in Boosts 2.0 was the short path from noticing something to changing it. The visual editor exposed colors, brightness, contrast, saturation and fonts. Zap let someone point at a section to remove it from view. A paintbrush in the address bar switched a saved Boost on or off. Visual Boosts could be shared through a gallery, with JavaScript excluded from sharing. These details come from [TechCrunch’s hands-on account of the 2023 release](https://techcrunch.com/2023/05/25/arc-browsers-new-tool-lets-you-remove-some-elements-from-a-website/). This review used public documentation and reporting. It did not involve running Arc or inspecting its private code.

## How Beanie handles the same problem

A designer may discover a problem on one button and need the team to change a component used on many pages. Consider the shop link on Terrain. Its label makes sense on the homepage. On the collection page the matching button says “Back to home.” Share the new fill and corners and both buttons improve while keeping their distinct labels.

| Designer’s question | Where to act | What survives |
| --- | --- | --- |
| Would a different type scale improve this site? | System → Text size | Scale relative to the original size of each sampled text element |
| Which other buttons would change? | Pick from page → matching component | Observed uses and candidate selector for review |
| Can I hide this section here? | Set Page scope and hide the component | A reversible display override for matching uses on that page |
| Can we keep my color edit but leave the copy alone? | Design → Edit across site → Use my edits across site | Checked properties move to the component with a reference to their origin |
| Did the change work on the next page? | Follow the link, then click the address-bar wand | Shared edits toggle together. Individual edits remain visible |
| What should the developer implement? | Capture each viewport, then System → Share | One offline file with proposals, evidence, an implementation brief and JSON |

Beanie uses a main-frame WebKit user script at document end in a dedicated [WKContentWorld](https://developer.apple.com/documentation/webkit/wkcontentworld). The script has its own JavaScript namespace and works with the rendered page’s DOM. The site can observe changes to that DOM. The app records scoped visual properties and inferred targets. It does not import user-authored scripts or publish changes to the site. Normal browsing can still submit real forms.

Rules belong to a project and an origin. The engine reapplies them when it observes a matching page or newly rendered content. A text-size slider uses original measurements to avoid compounding consecutive changes. Component exceptions outrank the broad appearance controls. Page exceptions outrank site rules. Element edits take final priority. To compare the entire proposal with the original use Before. To isolate shared changes use the wand.

## What to give an engineer

Open the Terrain HTML and drag each divider. Inspect the JSON at `designSystem.proposals`, compare each rule with its `coverage` samples and check `observations` for the page and viewport. The top-level `comparisons` array points to the paired images inside the file. The report omits pairs whose rule set changed. Recapture after a page redesign or a change to the page state, even if the rules did not change.

Confirm the underlying component in the repository. Prefer its existing token or variant. Test narrow widths, keyboard focus, contrast and wrapping after implementation. Similar elements can share a selector without sharing a source component. The matching pages are evidence from the browsing session. No crawl of unseen pages takes place.

## Verification

The pre-change checks exposed five missing paths, including direct access to site styles from the inspector and a way to compare shared changes separately. The source archive includes that baseline, reproducible tests and the latest results.

| Automated checks | Passed | What they covered |
| --- | ---: | --- |
| Chromium design, review and playtest regressions | 137 | Core 68, stories 30, jobs 23, iteration 16 |
| Chromium shared styles | 34 | Scope, preview, route changes, property transfer, undo and redo |
| Native WebKit design system | 15 | Variables, components, motion, page history and layout |
| Native WebKit site workflow | 17 | Picking, hiding, restoring, navigating, capturing and sharing |
| Native WebKit public pages | 8 | Load and local edit on example.com, W3C and Wikipedia, plus scale and preview on example.com |
| Offline HTML | 4 | Site scope, independent controls, image references, developer brief and 390 px layout |
| **Total** | **215** | Automated assertions |

The app build, signing verification, state tests, local MCP test and sample manifest validation were checked separately. Demo screenshots use fictional Terrain content. The native tests used an isolated driver with the app’s actual editor and WebKit. Chromium tests use a substitute for the native bridge. These were automated checks. No independent designer usability study was run.

Embedded frames, closed shadow trees, virtualized lists, custom rendering, motion between screenshots and inaccessible stylesheet rules can limit fidelity. Large documents are sampled. Inspect overlapping component selectors and check contrast after a tint. Test private sites separately. Review screenshots and paths for private data before sharing. See Guide.md for limits and storage.
