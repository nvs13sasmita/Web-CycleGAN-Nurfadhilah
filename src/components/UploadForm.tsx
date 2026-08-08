import React, { useState, useRef, ChangeEvent, FormEvent } from 'react';
import { UploadCloud as CloudUpload, X, ImagePlus, MapPin } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { convertImage } from '../services/api';
import { useFarmland } from '../contexts/FarmlandContext';
import Button from './common/Button';
import { Toast } from './common/Toast';
import Loader from './common/Loader';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

interface CoordinateError {
  latitude?: string;
  longitude?: string;
}

// Fungsi untuk mengkonversi DMS (Degrees, Minutes, Seconds) ke Decimal Degrees
const dmsToDecimal = (dms: number[], ref: string): number => {
  let decimal = dms[0] + dms[1] / 60 + dms[2] / 3600;
  if (ref === 'S' || ref === 'W') {
    decimal = -decimal;
  }
  return decimal;
};

// Fungsi untuk membaca EXIF data dan mengekstrak GPS coordinates
// Fungsi untuk membaca EXIF data dan mengekstrak GPS coordinates
const extractGPSFromExif = (file: File): Promise<{ latitude: number | null; longitude: number | null }> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const dataView = new DataView(arrayBuffer);
        
        // Check for JPEG format
        if (dataView.getUint16(0) !== 0xFFD8) {
          resolve({ latitude: null, longitude: null });
          return;
        }
        
        let offset = 2;
        let marker;
        
        // Find APP1 segment (EXIF data)
        while (offset < dataView.byteLength) {
          marker = dataView.getUint16(offset);
          if (marker === 0xFFE1) { // APP1 marker
            break;
          }
          if (marker >= 0xFFC0 && marker <= 0xFFCF) {
            resolve({ latitude: null, longitude: null });
            return;
          }
          offset += 2 + dataView.getUint16(offset + 2);
        }
        
        if (offset >= dataView.byteLength) {
          resolve({ latitude: null, longitude: null });
          return;
        }
        
        // Skip APP1 header
        offset += 4;
        
        // Check for EXIF identifier
        if (dataView.getUint32(offset) !== 0x45786966) { // "Exif"
          resolve({ latitude: null, longitude: null });
          return;
        }
        
        offset += 6; // Skip "Exif\0\0"
        
        // Read TIFF header
        const tiffOffset = offset;
        const byteOrder = dataView.getUint16(offset);
        const isLittleEndian = byteOrder === 0x4949;
        
        // Helper function to read based on endianness
        const readUint16 = (pos: number) => dataView.getUint16(pos, isLittleEndian);
        const readUint32 = (pos: number) => dataView.getUint32(pos, isLittleEndian);
        
        // Helper function to read rational value (fraction)
        const readRational = (pos: number): number => {
          const numerator = readUint32(pos);
          const denominator = readUint32(pos + 4);
          return denominator !== 0 ? numerator / denominator : 0;
        };
        
        offset += 2;
        
        // Skip TIFF magic number (should be 42)
        if (readUint16(offset) !== 42) {
          resolve({ latitude: null, longitude: null });
          return;
        }
        offset += 2;
        
        // Get offset to first IFD
        let ifdOffset = readUint32(offset);
        offset = tiffOffset + ifdOffset;
        
        let gpsIfdOffset = 0;
        
        // Read IFD entries to find GPS IFD
        const numEntries = readUint16(offset);
        offset += 2;
        
        for (let i = 0; i < numEntries; i++) {
          const tag = readUint16(offset);
          if (tag === 0x8825) { // GPS IFD tag
            offset += 8; // Skip type and count
            gpsIfdOffset = readUint32(offset);
            break;
          }
          offset += 12; // Each IFD entry is 12 bytes
        }
        
        if (gpsIfdOffset === 0) {
          resolve({ latitude: null, longitude: null });
          return;
        }
        
        // Read GPS IFD
        offset = tiffOffset + gpsIfdOffset;
        const gpsEntries = readUint16(offset);
        offset += 2;
        
        let latitudeRef = '';
        let longitudeRef = '';
        let latitudeDMS: number[] = [];
        let longitudeDMS: number[] = [];
        
        for (let i = 0; i < gpsEntries; i++) {
          const tag = readUint16(offset);
          const type = readUint16(offset + 2);
          const count = readUint32(offset + 4);
          const valueOffset = readUint32(offset + 8);
          
          switch (tag) {
            case 1: // GPSLatitudeRef
              if (count === 2) {
                // Read the character directly from the value field if it fits (4 bytes)
                latitudeRef = String.fromCharCode(dataView.getUint8(offset + 8));
              } else {
                latitudeRef = String.fromCharCode(dataView.getUint8(tiffOffset + valueOffset));
              }
              break;
            case 2: // GPSLatitude (3 rational values: degrees, minutes, seconds)
              if (count === 3 && type === 5) { // Type 5 = RATIONAL
                const latOffset = tiffOffset + valueOffset;
                latitudeDMS = [
                  readRational(latOffset),      // degrees
                  readRational(latOffset + 8),  // minutes  
                  readRational(latOffset + 16)  // seconds
                ];
              }
              break;
            case 3: // GPSLongitudeRef
              if (count === 2) {
                // Read the character directly from the value field if it fits (4 bytes)
                longitudeRef = String.fromCharCode(dataView.getUint8(offset + 8));
              } else {
                longitudeRef = String.fromCharCode(dataView.getUint8(tiffOffset + valueOffset));
              }
              break;
            case 4: // GPSLongitude (3 rational values: degrees, minutes, seconds)
              if (count === 3 && type === 5) { // Type 5 = RATIONAL
                const lngOffset = tiffOffset + valueOffset;
                longitudeDMS = [
                  readRational(lngOffset),      // degrees
                  readRational(lngOffset + 8),  // minutes
                  readRational(lngOffset + 16)  // seconds
                ];
              }
              break;
          }
          
          offset += 12;
        }
        
        // Convert DMS to decimal degrees
        let latitude = null;
        let longitude = null;
        
        if (latitudeDMS.length === 3 && latitudeRef) {
          latitude = dmsToDecimal(latitudeDMS, latitudeRef);
          console.log('GPS Latitude:', latitudeDMS, latitudeRef, '→', latitude);
        }
        
        if (longitudeDMS.length === 3 && longitudeRef) {
          longitude = dmsToDecimal(longitudeDMS, longitudeRef);
          console.log('GPS Longitude:', longitudeDMS, longitudeRef, '→', longitude);
        }
        
        resolve({ latitude, longitude });
        
      } catch (error) {
        console.error('Error reading EXIF data:', error);
        resolve({ latitude: null, longitude: null });
      }
    };
    
    reader.onerror = () => {
      resolve({ latitude: null, longitude: null });
    };
    
    reader.readAsArrayBuffer(file);
  });
};

const LocationMarker: React.FC<{
  position: [number, number];
  onPositionChange: (lat: number, lng: number) => void;
}> = ({ position, onPositionChange }) => {
  const map = useMapEvents({
    click(e) {
      onPositionChange(e.latlng.lat, e.latlng.lng);
    },
  });

  return position ? <Marker position={position} /> : null;
};

const UploadForm: React.FC = () => {
  const { addFarmland, loading, setLoading } = useFarmland();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<string>('');
  const [longitude, setLongitude] = useState<string>('');
  const [healthStatus, setHealthStatus] = useState<'healthy' | 'unhealthy'>('healthy');
  const [errors, setErrors] = useState<CoordinateError>({});
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [isExtractingGPS, setIsExtractingGPS] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Extract GPS coordinates from EXIF
      setIsExtractingGPS(true);
      try {
        const gpsData = await extractGPSFromExif(file);
        
        if (gpsData.latitude !== null && gpsData.longitude !== null) {
          setLatitude(gpsData.latitude.toFixed(6));
          setLongitude(gpsData.longitude.toFixed(6));
          setToast({
            message: 'GPS coordinates found and loaded from image!',
            type: 'success',
          });
        } else {
          setToast({
            message: 'No GPS coordinates found in image. Please set location manually.',
            type: 'info',
          });
        }
      } catch (error) {
        console.error('Error extracting GPS data:', error);
        setToast({
          message: 'Could not read GPS data from image.',
          type: 'info',
        });
      } finally {
        setIsExtractingGPS(false);
      }
    }
  };

  const handlePositionChange = (lat: number, lng: number) => {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!file.type.includes('image')) {
        setToast({
          message: 'Please upload an image file.',
          type: 'error',
        });
        return;
      }
      setSelectedFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Extract GPS coordinates from EXIF
      setIsExtractingGPS(true);
      try {
        const gpsData = await extractGPSFromExif(file);
        
        if (gpsData.latitude !== null && gpsData.longitude !== null) {
          setLatitude(gpsData.latitude.toFixed(6));
          setLongitude(gpsData.longitude.toFixed(6));
          setToast({
            message: 'GPS coordinates found and loaded from image!',
            type: 'success',
          });
        } else {
          setToast({
            message: 'No GPS coordinates found in image. Please set location manually.',
            type: 'info',
          });
        }
      } catch (error) {
        console.error('Error extracting GPS data:', error);
        setToast({
          message: 'Could not read GPS data from image.',
          type: 'info',
        });
      } finally {
        setIsExtractingGPS(false);
      }
    }
  };

  const clearFileSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateCoordinates = (): boolean => {
    const newErrors: CoordinateError = {};
    let valid = true;

    // Validate latitude (-90 to 90)
    const latValue = parseFloat(latitude);
    if (!latitude.trim()) {
      newErrors.latitude = 'Latitude is required';
      valid = false;
    } else if (isNaN(latValue)) {
      newErrors.latitude = 'Latitude must be a number';
      valid = false;
    } else if (latValue < -90 || latValue > 90) {
      newErrors.latitude = 'Latitude must be between -90 and 90';
      valid = false;
    }

    // Validate longitude (-180 to 180)
    const lngValue = parseFloat(longitude);
    if (!longitude.trim()) {
      newErrors.longitude = 'Longitude is required';
      valid = false;
    } else if (isNaN(lngValue)) {
      newErrors.longitude = 'Longitude must be a number';
      valid = false;
    } else if (lngValue < -180 || lngValue > 180) {
      newErrors.longitude = 'Longitude must be between -180 and 180';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const simulateProgress = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      if (progress >= 90) {
        clearInterval(interval);
      }
      setUploadProgress(progress);
    }, 200);

    return () => clearInterval(interval);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!selectedFile) {
      setToast({
        message: 'Please select an image file to upload.',
        type: 'error',
      });
      return;
    }

    if (!validateCoordinates()) {
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Start progress simulation
      const stopProgress = simulateProgress();

      // Convert image using the API
      const convertedImageUrl = await convertImage(selectedFile);

      // Stop progress simulation and set to 100%
      stopProgress();
      setUploadProgress(100);

      // Create new farmland entry
      const newFarmland = {
      originalImage: previewUrl!,
      convertedImage: convertedImageUrl,
      originalFileName: selectedFile.name,  // ← Nama file asli
      convertedFileName: 'converted_' + selectedFile.name, // ← Anda bisa sesuaikan sesuai pola backend
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      uploadDate: new Date().toISOString(),
      healthStatus,
    };

      // Kirim data ke backend
      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newFarmland),
      });

      if (!response.ok) {
        throw new Error('Failed to upload data');
      }

      const result = await response.json();
      console.log(result);

      // Show success message
      setToast({
        message: 'Image uploaded and converted successfully!',
        type: 'success',
      });

      // Reset form
      clearForm();
    } catch (error) {
      setToast({
        message: 'Error uploading data. Please try again.',
        type: 'error',
      });
      console.error('Upload error:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setLatitude('');
    setLongitude('');
    setHealthStatus('healthy');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload Area */}
        <div
          className={`
            border-2 border-dashed rounded-lg p-6 
            transition-colors duration-200 
            text-center
            ${
              selectedFile
                ? 'border-emerald-400 bg-emerald-50'
                : 'border-gray-300 hover:border-emerald-400 bg-gray-50 hover:bg-gray-100'
            }
          `}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {previewUrl ? (
            <div className="relative">
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-64 mx-auto rounded"
              />
              <button
                type="button"
                onClick={clearFileSelection}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors duration-200"
              >
                <X size={20} />
              </button>
              <p className="mt-2 text-sm text-gray-600">
                {selectedFile?.name} ({Math.round(selectedFile!.size / 1024)} KB)
              </p>
              {isExtractingGPS && (
                <p className="mt-1 text-sm text-blue-600">
                  Reading GPS data from image...
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-center">
                <ImagePlus className="h-12 w-12 text-gray-400" />
              </div>
              <div className="text-gray-600">
                <p className="font-medium">Click to upload or drag and drop</p>
                <p className="text-sm">PNG, JPG or JPEG (max. 10MB)</p>
                <p className="text-xs text-gray-500 mt-1">
                  GPS coordinates will be auto-extracted if available
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                leftIcon={<CloudUpload size={18} />}
              >
                Browse files
              </Button>
            </div>
          )}
        </div>

        {/* Map Selection Button */}
        <Button
          type="button"
          variant="outline"
          leftIcon={<MapPin size={18} />}
          onClick={() => setShowMap(!showMap)}
          className="w-full"
        >
          {showMap ? 'Hide Map' : 'Choose Location on Map'}
        </Button>

        {/* Map for coordinate selection */}
        {showMap && (
          <div className="h-[400px] rounded-lg overflow-hidden border border-gray-300">
            <MapContainer
              center={
                latitude && longitude
                  ? [parseFloat(latitude), parseFloat(longitude)]
                  : [0, 0]
              }
              zoom={latitude && longitude ? 10 : 2}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocationMarker
                position={
                  latitude && longitude
                    ? [parseFloat(latitude), parseFloat(longitude)]
                    : [0, 0]
                }
                onPositionChange={handlePositionChange}
              />
            </MapContainer>
          </div>
        )}

        {/* Coordinates Input */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="latitude"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Latitude
              {isExtractingGPS && (
                <span className="ml-2 text-xs text-blue-600">(Reading from EXIF...)</span>
              )}
            </label>
            <input
              type="text"
              id="latitude"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="Auto-filled from image or enter manually"
              className={`
                w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500
                ${errors.latitude ? 'border-red-500' : 'border-gray-300'}
                ${isExtractingGPS ? 'bg-blue-50' : ''}
              `}
              disabled={isExtractingGPS}
            />
            {errors.latitude && (
              <p className="mt-1 text-sm text-red-600">{errors.latitude}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="longitude"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Longitude
              {isExtractingGPS && (
                <span className="ml-2 text-xs text-blue-600">(Reading from EXIF...)</span>
              )}
            </label>
            <input
              type="text"
              id="longitude"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="Auto-filled from image or enter manually"
              className={`
                w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500
                ${errors.longitude ? 'border-red-500' : 'border-gray-300'}
                ${isExtractingGPS ? 'bg-blue-50' : ''}
              `}
              disabled={isExtractingGPS}
            />
            {errors.longitude && (
              <p className="mt-1 text-sm text-red-600">{errors.longitude}</p>
            )}
          </div>
        </div>

        {/* Health Status Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Health Status
          </label>
          <div className="flex gap-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio text-emerald-600"
                name="health-status"
                value="healthy"
                checked={healthStatus === 'healthy'}
                onChange={(e) => setHealthStatus(e.target.value as 'healthy' | 'unhealthy')}
              />
              <span className="ml-2">Sehat</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio text-red-600"
                name="health-status"
                value="unhealthy"
                checked={healthStatus === 'unhealthy'}
                onChange={(e) => setHealthStatus(e.target.value as 'healthy' | 'unhealthy')}
              />
              <span className="ml-2">Tidak Sehat</span>
            </label>
          </div>
        </div>

        {/* Progress bar */}
        {loading && (
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div
                className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300 ease-in-out"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-1 text-center">
              {uploadProgress < 100
                ? 'Converting image...'
                : 'Conversion complete!'}
            </p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            isLoading={loading}
            disabled={loading || !selectedFile || isExtractingGPS}
            className="w-full sm:w-auto"
          >
            {loading ? 'Processing...' : 'Upload & Convert'}
          </Button>
        </div>
      </form>

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default UploadForm;