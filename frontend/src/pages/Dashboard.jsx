import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  
  const [stats, setStats] = useState({
    customers: 0,
    agents: 0,
    policies: 0,
    claims: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const [custRes, polRes, claimRes] = await Promise.allSettled([
          apiClient.get('/customers?limit=100'),
          apiClient.get('/policies'),
          apiClient.get('/claims')
        ]);

        const custCount = custRes.status === 'fulfilled' ? (custRes.value.data?.data?.pagination?.total ?? custRes.value.data?.data?.customers?.length ?? 0) : 0;
        const polCount = polRes.status === 'fulfilled' ? (polRes.value.data?.data?.length ?? 0) : 0;
        const claimCount = claimRes.status === 'fulfilled' ? (claimRes.value.data?.data?.length ?? 0) : 0;

        setStats({
          customers: custCount,
          agents: 0,
          policies: polCount,
          claims: claimCount
        });
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="py-2">
        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
          Welcome Back {user?.name || 'User'}
        </h1>
        <p className="text-gray-500 font-medium mt-1">Here is the real-time operational overview of your insurance platform.</p>
      </div>

      {/* Metric Stat Cards Grid - 4 Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Customers Card */}
        <Link to="/customers" className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-md transition text-center flex flex-col justify-between group">
          <div>
            <h3 className="text-gray-700 font-bold text-base mb-2">Customers</h3>
            <p className="text-4xl font-extrabold text-blue-800 group-hover:scale-105 transition duration-150">
              {stats.customers}
            </p>
          </div>
          <p className="text-xs text-gray-400 font-semibold mt-4">Total Customers</p>
        </Link>

        {/* Agents Card */}
        <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm text-center flex flex-col justify-between">
          <div>
            <h3 className="text-gray-700 font-bold text-base mb-2">Agents</h3>
            <p className="text-4xl font-extrabold text-blue-800">
              {stats.agents}
            </p>
          </div>
          <p className="text-xs text-gray-400 font-semibold mt-4">Total Agents</p>
        </div>

        {/* Policies Card */}
        <Link to="/policies" className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-md transition text-center flex flex-col justify-between group">
          <div>
            <h3 className="text-gray-700 font-bold text-base mb-2">Policies</h3>
            <p className="text-4xl font-extrabold text-blue-800 group-hover:scale-105 transition duration-150">
              {stats.policies}
            </p>
          </div>
          <p className="text-xs text-gray-400 font-semibold mt-4">Total Policies</p>
        </Link>

        {/* Claims Card */}
        <Link to="/claims" className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-md transition text-center flex flex-col justify-between group">
          <div>
            <h3 className="text-gray-700 font-bold text-base mb-2">Claims</h3>
            <p className="text-4xl font-extrabold text-blue-800 group-hover:scale-105 transition duration-150">
              {stats.claims}
            </p>
          </div>
          <p className="text-xs text-gray-400 font-semibold mt-4">Total Claims</p>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
