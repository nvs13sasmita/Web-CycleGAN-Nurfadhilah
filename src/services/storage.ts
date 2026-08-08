import { Farmland } from '../types';

const API_BASE_URL = 'http://localhost:5000';

export const getFarmlands = async (): Promise<Farmland[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/farmlands`);
    if (!response.ok) throw new Error('Failed to fetch farmlands');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching farmlands:', error);
    return [];
  }
};

export const addFarmland = async (farmland: Farmland): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(farmland),
    });
    return response.ok;
  } catch (error) {
    console.error('Error adding farmland:', error);
    return false;
  }
};

// Optional (jika Anda ingin fitur hapus / reset data dari backend juga)
export const removeFarmlands = async (ids: string[]): Promise<void> => {
  await fetch(`${API_BASE_URL}/farmlands/delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ids }),
  });
};

export const clearAllFarmlands = async (): Promise<void> => {
  await fetch(`${API_BASE_URL}/farmlands/clear`, {
    method: 'DELETE',
  });
};
