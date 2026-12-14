// Node ESM entry point. The same API is available as window.Beanie in a browser.
import Beanie from './Resources/Studio/rules.js'
export const { $, rules, apply, connect, parse, stringify } = Beanie
export default Beanie
