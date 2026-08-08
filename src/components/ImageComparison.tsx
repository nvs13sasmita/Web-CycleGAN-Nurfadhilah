import React, { useState } from 'react';
import { Farmland } from '../types';

interface ImageComparisonProps {
  farmland: Farmland;
}

const ImageComparison: React.FC<ImageComparisonProps> = ({ farmland }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      const container = e.currentTarget.getBoundingClientRect();
      const position = ((e.clientX - container.left) / container.width) * 100;
      setSliderPosition(Math.max(0, Math.min(100, position)));
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const container = e.currentTarget.getBoundingClientRect();
    const touch = e.touches[0];
    const position = ((touch.clientX - container.left) / container.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, position)));
  };

  React.useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <div 
      className="relative w-full h-64 md:h-80 lg:h-96 overflow-hidden rounded-lg shadow-md select-none"
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchStart={() => setIsDragging(true)}
      onTouchEnd={() => setIsDragging(false)}
    >
      {/* Original Image (Background) */}
      <div 
        className="absolute top-0 left-0 w-full h-full bg-cover bg-center"
        style={{ backgroundImage: `url(${farmland.originalImage})` }}
      >
        <div className="absolute top-0 left-0 bg-black bg-opacity-50 text-white px-2 py-1 text-xs rounded-br-md">
          Original
        </div>
      </div>
      
      {/* Converted Image (Foreground with clip) */}
      <div 
        className="absolute top-0 left-0 h-full bg-cover bg-center"
        style={{ 
          backgroundImage: `url(${farmland.convertedImage})`,
          width: `${sliderPosition}%`,
          clipPath: `inset(0 0 0 0)`
        }}
      >
        <div className="absolute top-0 right-0 bg-emerald-600 bg-opacity-75 text-white px-2 py-1 text-xs rounded-bl-md">
          Converted
        </div>
      </div>
      
      {/* Slider */}
      <div 
        className="absolute top-0 bottom-0 w-0.5 bg-white cursor-ew-resize"
        style={{ left: `${sliderPosition}%` }}
        onMouseDown={handleMouseDown}
      >
        <div 
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-lg flex items-center justify-center cursor-ew-resize border-2 border-emerald-500"
        >
          <div className="flex flex-col items-center">
            <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-2 left-0 right-0 text-center text-xs bg-black bg-opacity-50 text-white py-1 mx-4 rounded">
        Slide to compare original and converted images
      </div>
    </div>
  );
};

export default ImageComparison;