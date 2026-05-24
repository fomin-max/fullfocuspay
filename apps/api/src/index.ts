import { buildApp } from './app.js'
import { config } from './config.js'
import { initCatalogScanner } from './services/catalogScanner.js'

const app = await buildApp()

try {
  await app.listen({ port: config.port, host: '0.0.0.0' })
  console.log(`API running on http://0.0.0.0:${config.port}`)
  // Start after server is up — non-blocking
  initCatalogScanner().catch(e => console.error('[catalog-scanner] init failed:', e))
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
