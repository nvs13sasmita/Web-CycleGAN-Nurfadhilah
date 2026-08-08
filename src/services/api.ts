import axios from 'axios';

const API_URL = 'http://localhost:5000/predict';

export const convertImage = async (imageFile: File): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await axios.post(API_URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      responseType: 'blob',
    });

    // Convert blob to base64
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(response.data);
    });
  } catch (error) {
  console.error('FULL AXIOS ERROR:', error);
  throw error;
}
};

export const exportToCSV = (farmlands: any[]): string => {
  if (farmlands.length === 0) return '';
  
  // Extract headers from the first farmland object
  const headers = ['id', 'latitude', 'longitude', 'uploadDate'];
  
  // Convert headers to CSV line
  const csvHeaders = headers.join(',');
  
  // Convert each farmland to CSV line
  const csvRows = farmlands.map(farmland => {
    return headers.map(header => {
      // Wrap value in quotes to handle commas in the value
      return `"${farmland[header]}"`;
    }).join(',');
  });
  
  // Combine headers and rows
  return [csvHeaders, ...csvRows].join('\n');
};