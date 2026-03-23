/* global L */
// Tells the linter that Leaflet's global variable `L` exists.

const center = { lat: 38.4405, lng: -122.7144 };
// Defines the default map center coordinates (Santa Rosa area).

const ui = {
  // Stores the status output element used for user messages.
  status: document.getElementById("status"),
  // Stores the element where center coordinates are displayed.
  centerCoords: document.getElementById("center-coords"),
};
// Collects frequently used DOM elements in one object.

ui.centerCoords.textContent = `${center.lat}, ${center.lng}`;
// Prints the default center coordinates into the panel.

const map = L.map("map", { zoomControl: true }).setView([center.lat, center.lng], 12);
// Creates the Leaflet map in the #map element and sets initial center + zoom.

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  // Allows zooming up to level 19 on this tile source.
  maxZoom: 19,
  // Required attribution text for OpenStreetMap usage.
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);
// Adds the OpenStreetMap tile layer onto the map.

function setStatus(message) {
  // Shows the provided message inside the status panel.
  ui.status.textContent = message;
}
// Helper function to avoid repeating status UI update code.

function isValidPlace(place) {
  // Returns true only when a place has all required valid fields.
  return (
    place &&
    typeof place.title === "string" &&
    place.title.trim().length > 0 &&
    typeof place.description === "string" &&
    typeof place.latitude === "number" &&
    typeof place.longitude === "number"
  );
}
// Used to validate each object loaded from places.json.

const sharedPopup = L.popup({ maxWidth: 300 });
// Creates one reusable popup (info window) for all place markers.

function renderPlaces(places) {
  // Loops through every valid place object from JSON.
  for (const place of places) {
    const marker = L.marker([place.latitude, place.longitude]).addTo(map);
    // Creates and adds a marker at this place's coordinates.

    marker.bindTooltip(place.title, { direction: "top" });
    // Shows the place title as a tooltip near the marker.

    marker.on("click", () => {
      // Handles marker click and opens the shared popup with place info.
      sharedPopup
        .setLatLng([place.latitude, place.longitude])
        // Positions the popup at this marker's location.
        .setContent(`<strong>${place.title}</strong><br>${place.description}`)
        // Fills popup with title and description from JSON.
        .openOn(map);
      // Opens the popup on the current map.

      setStatus(`Selected: ${place.title} (${place.latitude}, ${place.longitude})`);
      // Updates status text to show which marker was selected.
    });
  }
}
// Renders all place markers and wires click interactions.

async function loadPlaces() {
  // Starts async loading/parsing of external JSON file.
  try {
    const response = await fetch("places.json");
    // Requests marker data file from the server.
    if (!response.ok) {
      // Throws an error if HTTP status is not successful.
      throw new Error(`Failed to load places.json (${response.status})`);
    }

    const data = await response.json();
    // Converts response body into JavaScript data.
    if (!Array.isArray(data)) {
      // Ensures JSON root is an array of place objects.
      throw new Error("JSON file must contain an array of places.");
    }

    const places = data.filter(isValidPlace);
    // Keeps only place entries that pass the validation rules.
    if (places.length < 10) {
      // Enforces requirement of at least 10 valid locations.
      throw new Error("JSON must include at least 10 valid places.");
    }

    renderPlaces(places);
    // Draws all validated place markers on the map.
    setStatus(`Loaded ${places.length} map markers from places.json.`);
    // Confirms successful data load in the status panel.
  } catch (error) {
    // Catches fetch, parse, or validation errors.
    setStatus(`Unable to load external JSON marker data: ${error.message}`);
    // Displays user-friendly failure message.
  }
}
// Main loader function for external marker data.

const userIcon = L.divIcon({
  // CSS class name used for custom geolocation marker style.
  className: "user-location-icon",
  // Inner HTML for the custom icon element.
  html: '<span class="dot"></span>',
  // Pixel size of the icon element.
  iconSize: [22, 22],
  // Pixel anchor point (center) used for map positioning.
  iconAnchor: [11, 11],
});
// Defines a custom icon so user location marker looks different.

const geoMarker = L.marker([center.lat, center.lng], { icon: userIcon }).addTo(map);
// Creates the geolocation marker at the default center using custom icon.
geoMarker.bindTooltip("Your location", { direction: "top" });
// Adds a tooltip label to the geolocation marker.

geoMarker.on("click", () => {
  // Handles click event on the geolocation marker.
  setStatus("Clicked your geolocation marker.");
  // Updates status when user location marker is clicked.
});

setStatus("Loading marker data from external JSON...");
// Shows loading message before fetching marker data.
loadPlaces();
// Starts fetching and rendering markers from places.json.

if ("geolocation" in navigator) {
  // Checks if browser supports the Geolocation API.
  navigator.geolocation.getCurrentPosition(
    (position) => {
      // Runs when geolocation request succeeds.
      const { latitude, longitude } = position.coords;
      // Reads latitude and longitude from the geolocation result.
      geoMarker.setLatLng([latitude, longitude]);
      // Moves geolocation marker to the user's real position.
      setStatus(`Geolocation found: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      // Shows detected location in the status panel.
      map.flyTo([latitude, longitude], 13, { animate: true, duration: 0.8 });
      // Smoothly moves and zooms the map to user's location.
    },
    (error) => {
      // Runs when geolocation fails or user denies permission.
      setStatus(`Geolocation unavailable: ${error.message}.`);
      // Shows error reason in status panel.
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 },
    // Requests high accuracy with timeout and cache settings.
  );
} else {
  // Runs when the browser does not support geolocation.
  setStatus("Geolocation is not supported in this browser.");
  // Informs the user that geolocation cannot be used.
}

