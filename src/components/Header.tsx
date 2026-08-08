import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X, Crop } from 'lucide-react';

const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const navLinkClass = 'px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200';
  const activeClass = 'bg-emerald-700 text-white';
  const inactiveClass = 'text-gray-300 hover:bg-emerald-600 hover:text-white';

  return (
    <header className="bg-emerald-800 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <Crop className="h-8 w-8 text-white" />
              <span className="ml-2 text-white font-bold text-xl">FarmGAN</span>
            </div>
            <nav className="hidden md:ml-6 md:flex md:space-x-2">
              <NavLink
                to="/"
                className={({ isActive }) =>
                  `${navLinkClass} ${isActive ? activeClass : inactiveClass}`
                }
              >
                Upload
              </NavLink>
              <NavLink
                to="/map"
                className={({ isActive }) =>
                  `${navLinkClass} ${isActive ? activeClass : inactiveClass}`
                }
              >
                Map View
              </NavLink>
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `${navLinkClass} ${isActive ? activeClass : inactiveClass}`
                }
              >
                Admin
              </NavLink>
            </nav>
          </div>
          <div className="md:hidden flex items-center">
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-300 hover:bg-emerald-700 hover:text-white focus:outline-none"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={`md:hidden ${isMenuOpen ? 'block' : 'hidden'}`}>
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `block ${navLinkClass} ${isActive ? activeClass : inactiveClass}`
            }
            onClick={() => setIsMenuOpen(false)}
          >
            Upload
          </NavLink>
          <NavLink
            to="/map"
            className={({ isActive }) =>
              `block ${navLinkClass} ${isActive ? activeClass : inactiveClass}`
            }
            onClick={() => setIsMenuOpen(false)}
          >
            Map View
          </NavLink>
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `block ${navLinkClass} ${isActive ? activeClass : inactiveClass}`
            }
            onClick={() => setIsMenuOpen(false)}
          >
            Admin
          </NavLink>
        </div>
      </div>
    </header>
  );
};

export default Header;