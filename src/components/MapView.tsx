import React, { useState, useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useFarmland } from '../contexts/FarmlandContext';
import { Farmland } from '../types';
import { Map, Layers, Activity } from 'lucide-react';
import Button from './common/Button';
import ImageComparison from './ImageComparison';
import Card from './common/Card';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

// Custom icon for farmland markers
const farmlandIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Map center updater component
const MapUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    if (center[0] !== 0 && center[1] !== 0) {
      map.setView(center, zoom);
    }
  }, [center, map, zoom]);
  
  return null;
};

interface MapViewProps {
  isPage?: boolean;
}

const MapView: React.FC<MapViewProps> = ({ isPage = true }) => {
  const { farmlands, mapSettings, setMapSettings } = useFarmland();
  const [selectedFarmland, setSelectedFarmland] = useState<Farmland | null>(null);
  
  const mapStyles = {
    default: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    terrain: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
  };
  
  const handleStyleChange = (style: 'default' | 'satellite' | 'terrain') => {
    setMapSettings(prev => ({ ...prev, style }));
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (farmlands.length === 0) {
    return (
      <div className={`bg-gray-50 ${isPage ? 'p-4 rounded-lg' : ''}`}>
        <div className="text-center py-10">
          <Map className="mx-auto h-16 w-16 text-gray-400" />
          <h3 className="mt-2 text-sm font-semibold text-gray-900">No farmlands yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Upload some images with coordinates to see them on the map.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={isPage ? 'space-y-4' : ''}>
      <div className={`bg-white rounded-lg overflow-hidden ${isPage ? 'shadow-md' : ''}`}>
        <div className="p-4 bg-gray-50 border-b flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-800 flex items-center">
              <Map className="h-5 w-5 mr-2 text-emerald-600" />
              Farmland Map
            </h2>
            <p className="text-sm text-gray-600">
              {farmlands.length} farmland location{farmlands.length !== 1 ? 's' : ''} shown
            </p>
          </div>
          
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant={mapSettings.style === 'default' ? 'primary' : 'outline'}
              onClick={() => handleStyleChange('default')}
            >
              Default
            </Button>
            <Button
              size="sm"
              variant={mapSettings.style === 'satellite' ? 'primary' : 'outline'}
              onClick={() => handleStyleChange('satellite')}
            >
              Satellite
            </Button>
            <Button
              size="sm"
              variant={mapSettings.style === 'terrain' ? 'primary' : 'outline'}
              onClick={() => handleStyleChange('terrain')}
            >
              Terrain
            </Button>
          </div>
        </div>
        
        <div className={`${isPage ? 'h-[500px]' : 'h-[300px]'} relative`}>
          <MapContainer
            center={mapSettings.center}
            zoom={mapSettings.zoom}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer url={mapStyles[mapSettings.style]} />
            
            <MarkerClusterGroup chunkedLoading>
              {farmlands.map(farmland => (
                <Marker
                  key={farmland.id}
                  position={[farmland.latitude, farmland.longitude]}
                  icon={farmlandIcon}
                  eventHandlers={{
                    click: () => {
                      setSelectedFarmland(farmland);
                    }
                  }}
                >
                  <Popup>
                    <div className="text-center">
                      <img
                        src={farmland.originalImage}
                        alt="Farmland"
                        className="w-40 h-32 object-cover rounded mb-2"
                      />
                      <div className="text-sm font-medium">
                        {Number(farmland.latitude).toFixed(6)}, {Number(farmland.longitude).toFixed(6)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatDate(farmland.uploadDate)}
                      </div>
                      <div className="mt-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          farmland.healthStatus === 'healthy' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          <Activity className="w-3 h-3 mr-1" />
                          {farmland.healthStatus === 'healthy' ? 'Sehat' : 'Tidak Sehat'}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        className="mt-2"
                        onClick={() => setSelectedFarmland(farmland)}
                      >
                        View Details
                      </Button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
            
            <MapUpdater center={mapSettings.center} zoom={mapSettings.zoom} />
          </MapContainer>
          
          <div className="absolute bottom-4 right-4 z-[1000] bg-white rounded-md shadow-md p-1">
            <Button
              size="sm"
              variant="outline"
              className="!p-1"
              leftIcon={<Layers size={18} />}
              onClick={() => {
                // Cycle through map styles
                const styles: ('default' | 'satellite' | 'terrain')[] = ['default', 'satellite', 'terrain'];
                const currentIndex = styles.indexOf(mapSettings.style);
                const nextIndex = (currentIndex + 1) % styles.length;
                handleStyleChange(styles[nextIndex]);
              }}
            >
              Map Style
            </Button>
          </div>
        </div>
      </div>
      
      {isPage && selectedFarmland && (
        <Card title="Farmland Details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <ImageComparison farmland={selectedFarmland} />
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Location Information</h3>
                <div className="mt-2 grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <span className="block text-sm font-medium text-gray-500">Latitude</span>
                    <span className="block mt-1 text-sm text-gray-900">{Number(selectedFarmland.latitude).toFixed(6)}°</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="block text-sm font-medium text-gray-500">Longitude</span>
                    <span className="block mt-1 text-sm text-gray-900">{Number(selectedFarmland.longitude).toFixed(6)}°</span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-sm font-medium text-gray-500">Upload Date</span>
                    <span className="block mt-1 text-sm text-gray-900">{formatDate(selectedFarmland.uploadDate)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-sm font-medium text-gray-500">Health Status</span>
                    <span className={`inline-flex items-center px-3 py-1 mt-1 rounded-full text-sm font-medium ${
                      selectedFarmland.healthStatus === 'healthy' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      <Activity className="w-4 h-4 mr-2" />
                      {selectedFarmland.healthStatus === 'healthy' ? 'Sehat' : 'Tidak Sehat'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-900">Image Information</h3>
                <p className="mt-1 text-sm text-gray-500">
                  The uploaded image has been processed by our CycleGAN model, transforming the terrain visualization.
                  Use the slider to compare the original and processed images.
                </p>
              </div>
              
              <Button 
                onClick={() => setSelectedFarmland(null)}
                variant="secondary"
              >
                Close Details
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default MapView;