import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Farmland, MapSettings, Statistics } from '../types';
import { getFarmlands, addFarmland as saveFarmlandToDB } from '../services/storage';

interface FarmlandContextType {
  farmlands: Farmland[];
  setFarmlands: React.Dispatch<React.SetStateAction<Farmland[]>>;
  addFarmland: (farmland: Farmland) => Promise<void>;
  removeFarmlands: (ids: string[]) => void;
  clearAllFarmlands: () => void;
  mapSettings: MapSettings;
  setMapSettings: React.Dispatch<React.SetStateAction<MapSettings>>;
  statistics: Statistics;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const defaultMapSettings: MapSettings = {
  center: [0, 0],
  zoom: 3,
  style: 'default',
};

const defaultStats: Statistics = {
  totalFarmlands: 0,
  mostRecentUpload: null,
  northernmostPoint: null,
  southernmostPoint: null,
};

const FarmlandContext = createContext<FarmlandContextType | undefined>(undefined);

export const FarmlandProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [farmlands, setFarmlands] = useState<Farmland[]>([]);
  const [mapSettings, setMapSettings] = useState<MapSettings>(defaultMapSettings);
  const [statistics, setStatistics] = useState<Statistics>(defaultStats);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadFarmlands = async () => {
      setLoading(true);
      const storedFarmlands = await getFarmlands();
      setFarmlands(storedFarmlands);
      setLoading(false);
    };

    loadFarmlands();
  }, []);

  useEffect(() => {
    if (farmlands.length > 0) {
      const sortedByDate = [...farmlands].sort((a, b) =>
        new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()
      );
      const mostRecent = sortedByDate[0].uploadDate;

      const sortedByLat = [...farmlands].sort((a, b) => b.latitude - a.latitude);
      const northernmost: [number, number] = [sortedByLat[0].latitude, sortedByLat[0].longitude];
      const southernmost: [number, number] = [sortedByLat[sortedByLat.length - 1].latitude, sortedByLat[sortedByLat.length - 1].longitude];

      setStatistics({
        totalFarmlands: farmlands.length,
        mostRecentUpload: mostRecent,
        northernmostPoint: northernmost,
        southernmostPoint: southernmost,
      });

      setMapSettings(prev => ({
        ...prev,
        center: [sortedByDate[0].latitude, sortedByDate[0].longitude],
      }));
    } else {
      setStatistics(defaultStats);
    }
  }, [farmlands]);

  const addFarmland = async (farmland: Farmland) => {
    const success = await saveFarmlandToDB(farmland);
    if (success) {
      setFarmlands(prev => [...prev, farmland]);
    } else {
      console.error("Failed to save farmland to DB.");
    }
  };

  const removeFarmlands = (ids: string[]) => {
    // Optional: Tambahkan DELETE dari backend jika ingin sinkron
    setFarmlands(prev => prev.filter(farmland => !ids.includes(farmland.id)));
  };

  const clearAllFarmlands = () => {
    // Optional: Tambahkan DELETE ALL dari backend jika ingin sinkron
    setFarmlands([]);
  };

  return (
    <FarmlandContext.Provider
      value={{
        farmlands,
        setFarmlands,
        addFarmland,
        removeFarmlands,
        clearAllFarmlands,
        mapSettings,
        setMapSettings,
        statistics,
        loading,
        setLoading,
      }}
    >
      {children}
    </FarmlandContext.Provider>
  );
};

export const useFarmland = (): FarmlandContextType => {
  const context = useContext(FarmlandContext);
  if (context === undefined) {
    throw new Error('useFarmland must be used within a FarmlandProvider');
  }
  return context;
};
