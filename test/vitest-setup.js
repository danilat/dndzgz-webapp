import { config } from '@vue/test-utils'
import { Quasar } from 'quasar'

config.global.plugins.push([Quasar, {}])

// Node >= 25 defines its own global localStorage (undefined unless started with
// --localstorage-file), which shadows jsdom's. Point tests back at jsdom's storage.
for (const name of ['localStorage', 'sessionStorage']) {
  if (!globalThis[name] && globalThis.jsdom?.window?.[name]) {
    Object.defineProperty(globalThis, name, {
      value: globalThis.jsdom.window[name],
      configurable: true,
      writable: true,
    })
  }
}
