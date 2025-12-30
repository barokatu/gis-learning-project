import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, LayersControl, Polygon, Polyline, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet-routing-machine'
import 'leaflet/dist/leaflet.css'
import './App.css'

// Routing Component that responds to two points
const RoutingMachine = ({ waypoints }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || waypoints.length < 2) return;

    const routingControl = L.Routing.control({
      waypoints: waypoints.map(wp => L.latLng(wp[0], wp[1])),
      lineOptions: {
        styles: [{ color: 'blue', weight: 4 }]
      },
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      show: true
    }).addTo(map);

    return () => map.removeControl(routingControl);
  }, [map, waypoints]);

  return null;
};

// Component to handle map clicks
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click: (e) => {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
};

// Fix for default marker icons in Leaflet with build tools
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Helper to calculate approximate area in square meters
const calculateArea = (coords) => {
  if (coords.length < 3) return 0;
  let area = 0;
  const R = 6378137; // Earth's radius in meters

  for (let i = 0; i < coords.length; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    
    // Simple planar approximation for small areas
    const x1 = p1[1] * (Math.PI / 180) * R * Math.cos(p1[0] * (Math.PI / 180));
    const y1 = p1[0] * (Math.PI / 180) * R;
    const x2 = p2[1] * (Math.PI / 180) * R * Math.cos(p2[0] * (Math.PI / 180));
    const y2 = p2[0] * (Math.PI / 180) * R;
    
    area += (x1 * y2) - (x2 * y1);
  }
  
  return Math.abs(area / 2);
};

function App() {
  const position = [-7.7797542, 113.3868199]
  const [waypoints, setWaypoints] = useState([]);
  
  const handleMapClick = (coords) => {
    setWaypoints((prev) => {
      if (prev.length >= 2) return [coords]; // Reset to 1st point if already have 2
      return [...prev, coords];
    });
  };

  const clearRouting = () => setWaypoints([]);

  // Rumah Dika Path coordinates
  const myHome = [-7.775384, 113.387422];
  const roadToRumahDika = [
    myHome,
    [-7.775341, 113.387433],
    [-7.775276, 113.387004],
    [-7.774466, 113.387290],
    [-7.7741689, 113.386509]
  ];

  // Real coordinates for Kregenan Village outline
  const villageBoundary = [
    [-7.773725, 113.394224],
    [-7.774447, 113.390009],
    [-7.774342, 113.388610],
    [-7.774056, 113.388610],
    [-7.773875, 113.387455],
    [-7.772459, 113.386969],
    [-7.773806, 113.385965],
    [-7.776306, 113.385220],
    [-7.777828, 113.383639],
    [-7.778822, 113.383411],
    [-7.782135, 113.381663],
    [-7.783657, 113.379747],
    [-7.784840, 113.379246],
    [-7.786301, 113.386193],
    [-7.781496, 113.392117],
    [-7.773685, 113.394205],
  ];

  const areaSqMeters = calculateArea(villageBoundary);
  const areaHectares = (areaSqMeters / 10000).toFixed(2);

  return (
    <>
      <h1>Map of Kregenan, Kraksaan, Probolinggo, East Java.</h1>
      <div className="controls" style={{ marginBottom: '10px' }}>
        <button onClick={clearRouting}>Clear Routing</button>
        <p style={{ fontSize: '0.9em', color: '#666' }}>
          {waypoints.length === 0 && "Click on the map to set START point"}
          {waypoints.length === 1 && "Click on the map to set END point"}
          {waypoints.length === 2 && "Route calculated! Click again to reset."}
        </p>
      </div>
      <div className="card">
        <MapContainer center={position} zoom={15} scrollWheelZoom={true}>
          <MapClickHandler onMapClick={handleMapClick} />
          
          {waypoints.length > 0 && waypoints.map((wp, i) => (
            <Marker key={i} position={wp}>
              <Popup>{i === 0 ? "Start Point" : "End Point"}</Popup>
            </Marker>
          ))}

          {waypoints.length === 2 && <RoutingMachine waypoints={waypoints} />}

          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="OpenStreetMap">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Satellite View">
              <TileLayer
                attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EBP, and the GIS User Community'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            </LayersControl.BaseLayer>
          </LayersControl>

          {/* Village Outline */}
          <Polygon 
            pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.2 }} 
            positions={villageBoundary}
          >
            <Popup>
              <strong>Kregenan Village Area</strong><br />
              Estimated Area: {areaHectares} Hectares<br />
              ({(areaSqMeters).toLocaleString(undefined, {maximumFractionDigits: 0})} m²)
            </Popup>
          </Polygon>

          <Marker position={position}>
            <Popup>
              Kregenan, Kraksaan, <br /> Probolinggo, East Java.
            </Popup>
          </Marker>

          {/* Path to Rumah Dika */}
          <Polyline 
            positions={roadToRumahDika} 
            pathOptions={{ color: 'purple', weight: 5, dashArray: '10, 5' }} 
          >
            <Popup>Road to Rumah Dika</Popup>
          </Polyline>

          <Marker position={myHome}>
            <Popup>My Home</Popup>
          </Marker>

          <Marker position={[-7.7741689, 113.386509]}>
            <Popup>Rumah Dika</Popup>
          </Marker>
        </MapContainer>
      </div>
      <p className="read-the-docs">
        Check out the Leaflet examples in the <code>docs</code> folder for more inspiration!
      </p>
    </>
  )
}

export default App
