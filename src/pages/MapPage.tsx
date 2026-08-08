import React from 'react';
import MapView from '../components/MapView';

const MapPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Interactive Map</h1>
        <p className="text-gray-600">
          View all your farmland locations on the interactive map. Click on markers to see details.
        </p>
      </div>
      
      <MapView isPage={true} />
    </div>
  );
};

export default MapPage;