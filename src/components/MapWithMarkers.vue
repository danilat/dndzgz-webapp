<template>
  <div class="map-container">
    <GoogleMap
      ref="mapRef"
      :api-key="apiKey"
      :map-id="mapId"
      class="google-map"
      :center="center"
      :zoom="zoom"
      :disable-default-ui="true"
      :zoom-control="true"
      @idle="rememberView"
    >
      <AdvancedMarker
        v-for="(marker, index) in markers"
        :key="marker.id || index"
        :options="{
          position: { lat: marker.lat, lng: marker.lng },
          title: marker.title,
          gmpClickable: true,
        }"
        @click="showMarkerInfo(index)"
      >
        <template #content>
          <img :src="icon" :alt="marker.title" />
        </template>
      </AdvancedMarker>

      <InfoWindow
        v-if="infoWindow.opened"
        :options="{
          position: infoWindow.marker,
          pixelOffset: { width: 0, height: -35 },
        }"
        @closeclick="closeInfoWindow"
      >
        <div class="info-window-content">
          <q-btn
            v-if="infoWindowAction"
            flat
            dense
            color="primary"
            icon-right="arrow_forward"
            @click="goToInfoWindowAction(infoWindow.marker)"
            :label="infoWindow.content"
          />
          <div v-else>
            {{ infoWindow.content }}
          </div>
        </div>
      </InfoWindow>

      <AdvancedMarker
        v-if="currentPosition"
        :options="{
          position: currentPosition,
          title: 'Tu posición',
          gmpClickable: true,
        }"
        @click="center = currentPosition"
      >
        <template #content>
          <img src="https://maps.google.com/mapfiles/ms/icons/blue-dot.png" alt="Tu posición" />
        </template>
      </AdvancedMarker>

      <CustomControl position="RIGHT_BOTTOM">
        <q-btn
          round
          color="white"
          text-color="grey-8"
          icon="my_location"
          class="center-on-me"
          aria-label="Centrar en mi posición"
          :loading="locating"
          @click="centerOnMe"
        >
          <q-tooltip>Centrar en mi posición</q-tooltip>
        </q-btn>
      </CustomControl>

      <Polyline
        v-if="path"
        :options="{
          path: path,
          strokeColor: '#FF0000',
          strokeOpacity: 1.0,
          strokeWeight: 2,
        }"
      />
    </GoogleMap>

    <q-dialog v-model="showTooFarDialog" persistent>
      <q-card style="min-width: 280px">
        <q-card-section class="row items-center">
          <q-icon name="location_off" color="warning" size="2rem" class="q-mr-sm" />
          <span class="text-h6">Estás lejos de Zaragoza</span>
        </q-card-section>

        <q-card-section>
          Parece que estás algo lejos de Zaragoza. Esta aplicación está diseñada para los servicios
          de transporte de Zaragoza, por lo que el mapa se centrará en la ciudad y no en tu
          ubicación.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Entendido" color="primary" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useQuasar } from 'quasar'
import { GoogleMap, AdvancedMarker, InfoWindow, Polyline, CustomControl } from 'vue3-google-map'
import { useGeolocation } from '../composables/useGeolocation'
import { useMapView } from '../composables/useMapView'

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID

const props = defineProps({
  markers: { type: Array, required: true },
  icon: { type: String, required: true },
  infoWindowContentFormatter: { type: Function, required: true },
  infoWindowAction: { type: Function, default: null },
  path: { type: Array, default: null },
})

const DEFAULT_CENTER = { lat: 41.641184, lng: -0.894032 }
const MAX_DISTANCE_FROM_CENTER_KM = 30

const mapView = useMapView()
const center = ref(mapView.saved?.center ?? { ...DEFAULT_CENTER })
const zoom = ref(mapView.saved?.zoom ?? 16)
const mapRef = ref(null)

const rememberView = () => {
  const map = mapRef.value?.map
  if (!map) return
  const { lat, lng } = map.getCenter().toJSON()
  // Keep the bound center/zoom in sync with the map so setting them again
  // (e.g. centering on the user twice) always moves the map
  center.value = { lat, lng }
  zoom.value = map.getZoom()
  mapView.save({ center: center.value, zoom: zoom.value })
}
const { coords, getPosition } = useGeolocation()

const currentPosition = computed(() => coords.value)
const showTooFarDialog = ref(false)
const locating = ref(false)
const $q = useQuasar()

const infoWindow = ref({
  opened: false,
  marker: null,
  content: '',
})

/**
 * Calculates the distance in kilometers between two GPS coordinates
 * using the Haversine formula
 */
const calculateDistanceKm = (coord1, coord2) => {
  const EARTH_RADIUS_KM = 6371
  const toRadians = (degrees) => degrees * (Math.PI / 180)

  const lat1Rad = toRadians(coord1.lat)
  const lat2Rad = toRadians(coord2.lat)
  const deltaLat = toRadians(coord2.lat - coord1.lat)
  const deltaLng = toRadians(coord2.lng - coord1.lng)

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLng / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return EARTH_RADIUS_KM * c
}

const showMarkerInfo = (index) => {
  const selected = props.markers[index]
  infoWindow.value.marker = selected
  center.value = { lat: selected.lat, lng: selected.lng }
  infoWindow.value.content = props.infoWindowContentFormatter(selected)
  infoWindow.value.opened = true
}

const isNearZaragoza = (pos) => calculateDistanceKm(pos, DEFAULT_CENTER) <= MAX_DISTANCE_FROM_CENTER_KM

const centerOnMe = async () => {
  locating.value = true
  try {
    const pos = await getPosition({ refresh: true })
    if (isNearZaragoza(pos)) {
      center.value = pos
      zoom.value = 16
    } else {
      showTooFarDialog.value = true
    }
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    locating.value = false
  }
}

const closeInfoWindow = () => {
  infoWindow.value.opened = false
}

const goToInfoWindowAction = (marker) => {
  if (props.infoWindowAction) {
    props.infoWindowAction(marker)
  }
}

onMounted(async () => {
  try {
    const pos = await getPosition()
    // Returning to a map keeps the user's previous view instead of re-centering
    if (pos && !mapView.saved) {
      if (isNearZaragoza(pos)) {
        center.value = pos
      } else {
        showTooFarDialog.value = true
      }
    }
  } catch (err) {
    console.error('Geolocation failed', err)
  }
})
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 80vh; /* Adjust height as needed */
  position: relative;
}
.center-on-me {
  margin: 0 10px 10px 0;
}
.google-map {
  width: 100%;
  height: 100%;
}
</style>
