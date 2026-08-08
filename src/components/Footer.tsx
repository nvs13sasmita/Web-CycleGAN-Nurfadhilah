import React from 'react';
import { Crop } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-800 text-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center mb-4 md:mb-0">
            <Crop className="h-6 w-6 text-emerald-400" />
            <span className="ml-2 text-lg font-semibold">FarmGAN</span>
          </div>
          <div className="text-sm text-gray-400">
            © {new Date().getFullYear()} FarmGAN. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;