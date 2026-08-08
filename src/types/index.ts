export interface Farmland {
  id: string; // jika kolom ID ada di database (bisa optional)
  originalImage: string;
  convertedImage: string;
  originalFileName: string;
  convertedFileName: string;
  latitude: number;
  longitude: number;
  uploadDate: string;
  healthStatus: 'healthy' | 'unhealthy';
}

export interface MapSettings {
  center: [number, number];
  zoom: number;
  style: 'default' | 'satellite' | 'terrain';
}

export interface Statistics {
  totalFarmlands: number;
  mostRecentUpload: string | null;
  northernmostPoint: [number, number] | null;
  southernmostPoint: [number, number] | null;
}