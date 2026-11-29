// Last view (center + zoom) of each map, kept for the lifetime of the app so
// that coming back to a map from a detail page restores where the user was.
const views = new Map()

export function useMapView(key) {
  return {
    saved: views.get(key) ?? null,
    save: (view) => views.set(key, view),
  }
}

export function clearMapViews() {
  views.clear()
}
