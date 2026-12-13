import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
const source = readFileSync(process.argv[2], "utf8")
const raw = source.match(/<script id="(?:beanie|whitehat)-manifest" type="application\/json">([^<]+)<\/script>/)?.[1]
assert(raw,"Beanie data block missing")
const review = JSON.parse(raw)
assert(["whitehat.review","beanie.review"].includes(review.format))
assert.equal(review.version, 2)
const ids = new Set(review.ops.map(item => item.id))
assert.equal(ids.size, review.ops.length)
for (const item of review.ops) {
  assert(item.id && item.target.source)
  assert(item.related.every(id => ids.has(id)))
  assert(!item.stepId || review.flow.some(step => step.id === item.stepId))
}
for (const ref of [...(review.comparisons||[]).flatMap(p=>[p.before,p.after]),...review.flow.map(f=>f.image),...review.ops.flatMap(o=>Object.values(o.evidence))]){
  assert(ref.startsWith("#") && source.includes('id="'+ref.slice(1)+'"'), "Missing media reference")
}
process.stdout.write(JSON.stringify(review,null,2)+"\n")
