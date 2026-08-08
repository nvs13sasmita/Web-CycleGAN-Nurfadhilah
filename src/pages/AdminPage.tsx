import React from 'react';
import AdminDashboard from '../components/AdminDashboard';

const AdminPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">
          Manage uploaded farmland images, view statistics, and export data.
        </p>
      </div>
      
      <AdminDashboard />
    </div>
  );
};

export default AdminPage;