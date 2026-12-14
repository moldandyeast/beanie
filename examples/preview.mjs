// Pass the connected stdio MCP client from your agent host.
// This example uses Beanie's bundled Terrain home page.
import { writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { connect } from '../beanie.mjs'

export async function previewShop(client, directory = 'build/preview') {
  const result = await client.callTool({ name: 'list_feedback', arguments: {} })
  if (result.isError) throw Error(result.content[0].text)
  const { renderPage } = JSON.parse(result.content[0].text)
  if (renderPage !== 'beanie://terrain') {
    throw Error('Open Terrain home, allow region previews for this agent and close the dialog.')
  }
  const $ = connect(client, renderPage)
  const button = $('.shop')
  const before = await button.render({ padding: 8 })
  const after = await button.text('Shop trail gear')
    .css({ backgroundColor: '#caff75', borderRadius: 3 })
    .render({ padding: 8 })

  await mkdir(directory, { recursive: true })
  for (const [name, shot] of Object.entries({ before, after })) {
    await writeFile(join(directory, name + '.png'), Buffer.from(shot.image.data, 'base64'))
  }
  return { before, after }
}
