import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

const CENTER = [30.2960, 79.1090]
const ZOOM = 18

function FlyToPlot({ target }) {
  const map = useMap()
  if (target) {
    const coords = target.geometry.coordinates[0][0]
    const lngs = coords.map(c => c[0])
    const lats = coords.map(c => c[1])
    const bounds = [
      [Math.min(...lats), Math.min(...lngs)],
      [Math.max(...lats), Math.max(...lngs)],
    ]
    map.fitBounds(bounds, { padding: [80, 80], maxZoom: 17 })
  }
  return null
}

export default function App() {
  const [search, setSearch] = useState('')
  const [selectedPlot, setSelectedPlot] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [plotsData, setPlotsData] = useState(null)

  useEffect(() => {
    fetch('/village-plots.geojson')
      .then(r => r.json())
      .then(setPlotsData)
  }, [])

  const plots = plotsData?.features ?? []

  const handleSearch = (val) => {
    setSearch(val)
    if (!val.trim()) {
      setSelectedPlot(null)
      setFlyTarget(null)
      return
    }
    const found = plots.find(
      f => String(f.properties.plot_no) === val.trim()
    )
    setSelectedPlot(found || null)
    setFlyTarget(found || null)
  }

  const handleClear = () => {
    setSearch('')
    setSelectedPlot(null)
    setFlyTarget(null)
  }

  const styleFeature = (feature) => {
    const isSelected =
      selectedPlot &&
      feature.properties.plot_no === selectedPlot.properties.plot_no
    return {
      color: isSelected ? '#ff6b35' : '#00e5ff',
      weight: isSelected ? 3 : 2,
      fillColor: isSelected ? '#ff6b35' : '#00e5ff',
      fillOpacity: isSelected ? 0.45 : 0.15,
    }
  }

  const onEachFeature = (feature, layer) => {
    const { plot_no, owener } = feature.properties

    // permanent plot number label on the polygon
    layer.bindTooltip(`${plot_no}`, {
      permanent: true,
      direction: 'center',
      className: 'plot-label',
    })

    layer.bindPopup(
      `<div class="popup-inner">
        <div class="popup-title">Plot No: ${plot_no}</div>
        <div class="popup-owner">Owner: ${owener}</div>
      </div>`
    )

    layer.on('click', () => {
      setSelectedPlot(feature)
      setSearch(String(plot_no))
      setFlyTarget(feature)
    })
  }

  const notFound = search.trim() && !selectedPlot

  return (
    <div className="app">
      <div className="search-panel">
        <div className="search-title">
          <span>Nagrasu Village Plot Map</span>
          <small>Rudarparyag Uttarakhand, India</small>
        </div>

        <div className="search-row">
          <input
            type="number"
            placeholder="Enter plot number..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
          {search && (
            <button className="clear-btn" onClick={handleClear}>✕</button>
          )}
        </div>

        {notFound && <div className="not-found">Plot "{search}" not found</div>}

        {selectedPlot && (
          <div className="result-card">
            <div className="result-no">Plot {selectedPlot.properties.plot_no}</div>
            <div className="result-owner">Owner: {selectedPlot.properties.owener}</div>
          </div>
        )}
      </div>

      <div className="map-wrap">
        <MapContainer center={CENTER} zoom={ZOOM} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Tiles &copy; Esri"
            maxZoom={21}
            maxNativeZoom={17}
          />
          {plotsData && (
            <GeoJSON
              key={selectedPlot?.properties.plot_no ?? 'all'}
              data={plotsData}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />
          )}
          {flyTarget && <FlyToPlot target={flyTarget} />}
        </MapContainer>
      </div>
    </div>
  )
}
