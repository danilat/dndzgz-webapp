import { describe, it, expect, beforeEach } from 'vitest'
import { useMapView, clearMapViews } from '../useMapView'

describe('useMapView', () => {
  beforeEach(() => clearMapViews())

  it('has no saved view the first time a map is shown', () => {
    expect(useMapView('tram').saved).toBeNull()
  })

  it('restores the last saved view of the same map', () => {
    const view = { center: { lat: 41.65, lng: -0.88 }, zoom: 14 }
    useMapView('tram').save(view)

    expect(useMapView('tram').saved).toEqual(view)
  })

  it('keeps the views of different maps apart', () => {
    useMapView('tram').save({ center: { lat: 1, lng: 2 }, zoom: 10 })

    expect(useMapView('bus').saved).toBeNull()
  })
})
