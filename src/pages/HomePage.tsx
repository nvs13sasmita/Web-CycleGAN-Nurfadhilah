import React from 'react';
import UploadForm from '../components/UploadForm';
import { Crop } from 'lucide-react';
import Card from '../components/common/Card';

const HomePage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8 text-center">
        <div className="flex justify-center">
          <Crop className="h-12 w-12 text-emerald-600" />
        </div>
        <h1 className="mt-4 text-3xl font-bold text-gray-900">FarmGAN Image Converter</h1>
        <p className="mt-2 text-lg text-gray-600 max-w-2xl mx-auto">
          Upload farmland images and transform them using our advanced CycleGAN model.
          Add location data to visualize your farmlands on the map.
        </p>
      </div>
      
      <Card>
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Upload Farmland Image</h2>
        <UploadForm />
      </Card>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-emerald-100 text-emerald-600 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900">Upload</h3>
          <p className="mt-2 text-sm text-gray-500">
            Upload your farmland images and specify the exact latitude and longitude coordinates.
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-emerald-100 text-emerald-600 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900">Transform</h3>
          <p className="mt-2 text-sm text-gray-500">
            Our CycleGAN model processes your image and generates a transformed version with unique characteristics.
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-emerald-100 text-emerald-600 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900">Visualize</h3>
          <p className="mt-2 text-sm text-gray-500">
            View all your farmlands on an interactive map. Compare original and transformed images side by side.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;