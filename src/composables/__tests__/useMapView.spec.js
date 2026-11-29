import { describe, it, expect, beforeEach } from 'vitest'
import { useMapView, clearMapView } from '../useMapView'

describe('useMapView', () => {
  beforeEach(() => clearMapView())

  it('has no saved view the first time a map is shown', () => {
    expect(useMapView().saved).toBeNull()
  })

  it('restores the last saved view, shared by all maps', () => {
    const view = { center: { lat: 41.65, lng: -0.88 }, zoom: 14 }
    useMapView().save(view)

    expect(useMapView().saved).toEqual(view)
  })

  it('keeps the view in localStorage so it survives reloads', () => {
    useMapView().save({ center: { lat: 41.65, lng: -0.88 }, zoom: 14 })

    expect(JSON.parse(localStorage.getItem('dndzgz-map-view')).zoom).toBe(14)
  })

  it('ignores a corrupt stored view', () => {
    localStorage.setItem('dndzgz-map-view', '{not json')

    expect(useMapView().saved).toBeNull()
  })
})
