import React, { useState, useEffect } from 'react';
import { Download, Trash2, Search, Filter, SortDesc, FileSpreadsheet, Activity, X } from 'lucide-react';
import { useFarmland } from '../contexts/FarmlandContext';
import { Farmland } from '../types';
import { exportToCSV } from '../services/api';
import Button from './common/Button';
import Card from './common/Card';
import { Toast } from './common/Toast';
import ImageComparison from './ImageComparison';

const AdminDashboard: React.FC = () => {
  const { farmlands, removeFarmlands, statistics } = useFarmland();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortField, setSortField] = useState<'date' | 'lat' | 'lng'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [filteredFarmlands, setFilteredFarmlands] = useState<Farmland[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [selectedFarmland, setSelectedFarmland] = useState<Farmland | null>(null);

  useEffect(() => {
    let filtered = [...farmlands];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        farmland =>
          farmland.latitude.toString().includes(query) ||
          farmland.longitude.toString().includes(query)
      );
    }

    if (dateFilter) {
      const filterDate = new Date(dateFilter);
      filtered = filtered.filter(farmland => {
        const uploadDate = new Date(farmland.uploadDate);
        return (
          uploadDate.getFullYear() === filterDate.getFullYear() &&
          uploadDate.getMonth() === filterDate.getMonth() &&
          uploadDate.getDate() === filterDate.getDate()
        );
      });
    }

    filtered.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime();
      } else if (sortField === 'lat') {
        comparison = a.latitude - b.latitude;
      } else if (sortField === 'lng') {
        comparison = a.longitude - b.longitude;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    setFilteredFarmlands(filtered);
  }, [farmlands, searchQuery, dateFilter, sortField, sortDirection]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredFarmlands.map(f => f.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(selectedId => selectedId !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleDelete = () => {
    if (selectedIds.length === 0) return;
    
    removeFarmlands(selectedIds);
    setToast({
      message: `Successfully deleted ${selectedIds.length} farmland${selectedIds.length > 1 ? 's' : ''}.`,
      type: 'success',
    });
    setSelectedIds([]);
  };

  const handleExport = () => {
    if (filteredFarmlands.length === 0) {
      setToast({
        message: 'No data to export.',
        type: 'error',
      });
      return;
    }

    const csv = exportToCSV(filteredFarmlands);
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `farmlands_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setToast({
      message: `Exported ${filteredFarmlands.length} farmland records to CSV.`,
      type: 'success',
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (farmlands.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 text-center">
        <FileSpreadsheet className="h-12 w-12 text-gray-400 mx-auto" />
        <h3 className="mt-2 text-lg font-medium text-gray-900">No data available</h3>
        <p className="mt-1 text-sm text-gray-500">
          Upload some farmland images to see statistics and manage your data.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="!p-0">
          <div className="p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Farmlands</h3>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{statistics.totalFarmlands}</p>
          </div>
        </Card>

        <Card className="!p-0">
          <div className="p-6">
            <h3 className="text-sm font-medium text-gray-500">Latest Upload</h3>
            <p className="mt-2 text-lg font-semibold text-gray-900">
              {statistics.mostRecentUpload ? formatDate(statistics.mostRecentUpload) : 'N/A'}
            </p>
          </div>
        </Card>

        <Card className="!p-0">
          <div className="p-6">
            <h3 className="text-sm font-medium text-gray-500">Northernmost Point</h3>
            <p className="mt-2 text-lg font-semibold text-gray-900">
              {statistics.northernmostPoint
                ? `${statistics.northernmostPoint[0].toFixed(4)}°, ${statistics.northernmostPoint[1].toFixed(4)}°`
                : 'N/A'}
            </p>
          </div>
        </Card>

        <Card className="!p-0">
          <div className="p-6">
            <h3 className="text-sm font-medium text-gray-500">Southernmost Point</h3>
            <p className="mt-2 text-lg font-semibold text-gray-900">
              {statistics.southernmostPoint
                ? `${statistics.southernmostPoint[0].toFixed(4)}°, ${statistics.southernmostPoint[1].toFixed(4)}°`
                : 'N/A'}
            </p>
          </div>
        </Card>
      </div>

      {/* Filters & Controls */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
              Search by Coordinates
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                id="search"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                placeholder="Search coordinates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="date-filter" className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Date
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="date"
                id="date-filter"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sort-by" className="block text-sm font-medium text-gray-700 mb-1">
              Sort By
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SortDesc className="h-4 w-4 text-gray-400" />
              </div>
              <select
                id="sort-by"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                value={sortField}
                onChange={(e) => setSortField(e.target.value as 'date' | 'lat' | 'lng')}
              >
                <option value="date">Upload Date</option>
                <option value="lat">Latitude</option>
                <option value="lng">Longitude</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sort-dir" className="block text-sm font-medium text-gray-700 mb-1">
              Sort Direction
            </label>
            <select
              id="sort-dir"
              className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
              value={sortDirection}
              onChange={(e) => setSortDirection(e.target.value as 'asc' | 'desc')}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <div className="text-sm text-gray-500">
            {filteredFarmlands.length} of {farmlands.length} farmlands shown
          </div>
          <div className="space-x-2">
            <Button
              variant="secondary"
              leftIcon={<Download size={16} />}
              onClick={handleExport}
              disabled={filteredFarmlands.length === 0}
            >
              Export CSV
            </Button>
            <Button
              variant="danger"
              leftIcon={<Trash2 size={16} />}
              onClick={handleDelete}
              disabled={selectedIds.length === 0}
            >
              Delete Selected
            </Button>
          </div>
        </div>
      </Card>

      {/* Farmland Table */}
      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                    checked={
                      filteredFarmlands.length > 0 &&
                      selectedIds.length === filteredFarmlands.length
                    }
                    onChange={handleSelectAll}
                    disabled={filteredFarmlands.length === 0}
                  />
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Image
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Latitude
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Longitude
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Upload Date
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Health Status
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredFarmlands.map((farmland) => (
                <tr key={farmland.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                      checked={selectedIds.includes(farmland.id)}
                      onChange={() => handleSelectOne(farmland.id)}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-16 w-16">
                        <img
                          className="h-16 w-16 object-cover rounded cursor-pointer"
                          src={farmland.originalImage}
                          alt=""
                          onClick={() => setSelectedFarmland(farmland)}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{farmland.latitude.toFixed(6)}°</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{farmland.longitude.toFixed(6)}°</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatDate(farmland.uploadDate)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      farmland.healthStatus === 'healthy' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      <Activity className="w-3 h-3 mr-1" />
                      {farmland.healthStatus === 'healthy' ? 'Sehat' : 'Tidak Sehat'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<Trash2 size={14} />}
                      onClick={() => removeFarmlands([farmland.id])}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredFarmlands.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-500">
                    No farmlands match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Detailed View Modal */}
      {selectedFarmland && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Farmland Details</h2>
                <button
                  onClick={() => setSelectedFarmland(null)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <ImageComparison farmland={selectedFarmland} />
                </div>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Location Information</h3>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <span className="block text-sm font-medium text-gray-500">Latitude</span>
                        <span className="block mt-1 text-sm text-gray-900">{selectedFarmland.latitude.toFixed(6)}°</span>
                      </div>
                      <div>
                        <span className="block text-sm font-medium text-gray-500">Longitude</span>
                        <span className="block mt-1 text-sm text-gray-900">{selectedFarmland.longitude.toFixed(6)}°</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Upload Information</h3>
                    <div className="mt-2">
                      <span className="block text-sm font-medium text-gray-500">Date & Time</span>
                      <span className="block mt-1 text-sm text-gray-900">{formatDate(selectedFarmland.uploadDate)}</span>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Health Status</h3>
                    <div className="mt-2 p-4 rounded-lg bg-gray-50">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        selectedFarmland.healthStatus === 'healthy' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        <Activity className="w-4 h-4 mr-2" />
                        {selectedFarmland.healthStatus === 'healthy' ? 'Sehat' : 'Tidak Sehat'}
                      </div>
                      <p className="mt-2 text-sm text-gray-600">
                        {selectedFarmland.healthStatus === 'healthy' 
                          ? 'This farmland shows signs of healthy vegetation and proper maintenance.'
                          : 'This farmland may require attention due to potential health issues.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

export default AdminDashboard;