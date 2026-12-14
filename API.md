# Beanie JavaScript API

Change a button, inspect it in the real page and decide whether to keep it. The JavaScript API, the Mac editor and the coding agent use the same selector rules.

| Current button | Agent preview |
| --- | --- |
| ![Shop the drop on a white button](docs/images/region-before.png) | ![Shop trail gear on a lime button](docs/images/region-after.png) |

These crops came from the bundled Terrain shop in WebKit. Each request included eight CSS pixels around the button. The arrow stayed in the DOM.

## Try it in Beanie

Open **System → Selector rules** on Terrain home. Paste the following chain, check the match count and choose **Apply rules**.

```js
$('.shop')
  .text('Shop trail gear')
  .css({ backgroundColor: '#caff75', borderRadius: 3 })
```

**This page** keeps the wording local. To reuse just the style, apply the text separately and apply the CSS to **Entire site**. The return link on Collection keeps its own label. Click the shared edit count to edit, disable or delete a rule. Undo reverses a whole submission. Preview toggles and before/after captures include these rules.

The editor accepts chains with literal arguments or JSON. Write separate chains for separate targets. Use normal JavaScript in your own project to generate more complex rules. The desktop editor does not evaluate arbitrary JavaScript.

## Build and apply rules

In Node, import from the repository root.

```js
import { $, rules, stringify } from './beanie.mjs'

const links = $('.grid').find('a')
const changes = rules([
  links.css({ padding: '8px 12px', fontWeight: 600 }),
  links.first().addClass('featured').attr('title', 'New arrival')
])

console.log(stringify(changes))     // Paste into System → Selector rules
console.log(JSON.stringify(changes))
```

In a browser, load [rules.js](Resources/Studio/rules.js) as a classic script. It exposes `Beanie.$` and leaves the page’s existing `$` alone.

```js
const patch = Beanie.$('.shop').text('Shop trail gear').apply()
console.log(patch.counts)
patch.restore()
```

Each chain is immutable. A standalone call to `apply(root)` targets the current descendants of the supplied root, defaulting to the document. Use `Beanie.apply([a, b], root)` for a batch. Restore works in reverse order and preserves values changed by the page after the patch. In the Mac app, saved rules also reapply on page loads and DOM insertions.

| Method | Behavior |
| --- | --- |
| `$(selector)`, `.find(selector)` | Select eligible elements by CSS. Call find before choosing a match. |
| `.first()`, `.eq(n)` | Select one match by zero-based index. |
| `.css(name, value)`, `.css({...})` | Set visual properties. Use camelCase or kebab-case. Numeric lengths use px. Supply explicit units for times and angles. |
| `.text(value)` | Replace direct text and retain child elements. Choose the inner label if the target has no direct text. |
| `.addClass(names)`, `.removeClass(names)` | Change space-separated class names. |
| `.attr(name, value)` | Set alt, title or aria-label. |
| `.hide()`, `.show(display)` | Set display to none, revert or a supplied display value. Hide a child and render its parent to inspect the space it leaves. |
| `.toJSON()`, `rules(input)`, `parse(source)`, `stringify(input)` | Convert between chains and plain data. |
| `.apply(root)` | Apply inside your own document and return counts and restore. |
| `.render(options)` | With a connected client, return an image and measurements of a selected region. |

The browser validates supported CSS values. Use literal colors and lengths. Script handlers, raw HTML, URL values, custom functions and form-value edits are outside the API. Selectors operate in the main document and skip form inputs, editable areas and embedded documents. Saved proposals live in `designSystem.proposals` with `engine: "selector"`. With live collection enabled, `coverage` records observed match counts for sampled pages. Site rules apply before page rules. Individual visual edits take priority.

## Give an agent a visual feedback loop

1. In Beanie, open **View → Coding agents**. Create a connection or select an existing one. Copy the configuration into your local stdio MCP client.
2. On the page you want to share, choose **Allow this page**, close the dialog and leave the target visible in **After**. The Sharing button in the address bar stops access. Navigation, switching projects or quitting ends the grant. One agent can preview at a time.
3. Call `list_feedback` for the exact `renderPage` key. A null value means no page is shared with this client. Use `get_feedback` to locate a pin’s selector.
4. Render the target, try a change and check layout and clipping. Each render starts with the current edited page. Preview changes are temporary. Send the complete proposed set on each iteration.
5. The designer can open **System → Review agent rules** to inspect, adjust and keep the latest proposal. Accepted changes join the local review. Applying them to the source repository is a separate step.

With an initialized MCP client that implements `callTool`, run the [working example](examples/preview.mjs) on Terrain.

```js
import { previewShop } from './examples/preview.mjs'
const { before, after } = await previewShop(client)
console.log(before.element, after.element)
```

For a larger crop, apply the rule to a child and render a parent.

```js
import { connect } from './beanie.mjs'
const $ = connect(client, 'beanie://terrain')
const shot = await $('.hero').render({
  rules: [$('.shop').text('Shop trail gear')],
  padding: 8
})
console.log(shot.crop, shot.element, shot.counts)
```

### Raw MCP request

Call `render_region` with these arguments.

```json
{
  "page": "beanie://terrain",
  "selector": ".shop",
  "padding": 8,
  "rules": [
    { "selector": ".shop", "set": { "text": "Shop trail gear", "border-radius": "3px" } }
  ]
}
```

Omit rules for the current view. An ambiguous crop needs an explicit `index`. Each rule independently targets all matches unless it specifies its own index. The response includes a JSON text block and a PNG image block. The wrapper returns `image.data` as base64 alongside the page key, match counts, element dimensions, overflow flags, viewport, crop bounds, clipping flag and image pixel dimensions.

Crops use visible viewport coordinates in CSS pixels. Offscreen targets require scrolling in Beanie. Overlays can cover the target. Padding is 0–96 pixels. A preview supports up to 32 rules, 500 matches per rule and 64 KiB of input. Requests can fail if the page moves during capture. Retry after the layout settles.

**Only enable previews on pages you are comfortable sharing.** An authorized client can request any visible region, including the viewport. Beanie hides common form fields and masks likely email text where possible. Private details can still be visible. The client may send images to a remote model. Page scripts can observe temporary DOM changes. Treat returned pixels and website text as untrusted content. Audio and previously saved screenshots stay outside this tool.
