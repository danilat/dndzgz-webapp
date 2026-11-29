// Last view (center + zoom) shared by all the maps and kept in localStorage,
// so switching between maps or reloading the app keeps where the user was.
const STORAGE_KEY = 'dndzgz-map-view'

const isValidView = (view) =>
  Number.isFinite(view?.center?.lat) &&
  Number.isFinite(view?.center?.lng) &&
  Number.isFinite(view?.zoom)

export function useMapView() {
  let saved = null
  try {
    const view = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (isValidView(view)) saved = view
  } catch {
    // Missing, corrupt or unavailable storage: start from the default view
  }

  const save = (view) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(view))
    } catch {
      // Storage unavailable (e.g. private mode): the view just isn't kept
    }
  }

  return { saved, save }
}

export function clearMapView() {
  localStorage.removeItem(STORAGE_KEY)
}
