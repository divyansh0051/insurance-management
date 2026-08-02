import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Loader2, TrendingUp, DollarSign, Users, Award, ShieldAlert } from 'lucide-react';
import { Line, Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Reports = () => {
  const { user } = useAuth();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/reports/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading dashboard statistics diagrams.');
    } finally {
      setLoading(false);
    }
  };

  if (user.role !== 'ADMIN') {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200">
        <p className="font-semibold text-center">Unauthorized. Only administrators are allowed to view reports dashboard.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 min-h-[300px]">
        <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200">
        <p className="font-semibold text-center">{error || 'No data returned from backend.'}</p>
      </div>
    );
  }

  // Prepping charts formats
  // 1. Claims status breakdown
  const claimsLabels = data.claimsStatusGrouping.map(c => c.status);
  const claimsCounts = data.claimsStatusGrouping.map(c => c._count.id);
  const claimsChartData = {
    labels: claimsLabels,
    datasets: [{
      label: 'Claims Volume',
      data: claimsCounts,
      backgroundColor: [
        'rgba(34, 197, 94, 0.65)',  // Approved - Green
        'rgba(234, 179, 8, 0.65)',  // Submitted/Pending - Yellow
        'rgba(59, 130, 246, 0.65)',   // Verified - Blue
        'rgba(239, 68, 68, 0.65)'    // Rejected - Red
      ],
      borderColor: [
        'rgb(34, 197, 94)',
        'rgb(234, 179, 8)',
        'rgb(59, 130, 246)',
        'rgb(239, 68, 68)'
      ],
      borderWidth: 1.5,
    }]
  };

  // 2. Policy premium sum by policyType
  const policyTypes = data.policyTypeDist.map(p => p.policyType);
  const policySums = data.policyTypeDist.map(p => p._sum.premiumAmount || 0);
  const policiesChartData = {
    labels: policyTypes,
    datasets: [{
      label: 'Total Issued Premiums Value (Rs.)',
      data: policySums,
      backgroundColor: 'rgba(57, 185, 237, 0.55)', // Custom Primary Sky Blue
      borderColor: 'rgb(57, 185, 237)',
      borderWidth: 1.5
    }]
  };

  // 3. User customer registration growth
  const growthLabels = data.customerGrowth.map(g => `${g.year}-${g.month}`);
  const growthCounts = data.customerGrowth.map(g => g.count);
  const growthChartData = {
    labels: growthLabels,
    datasets: [{
      label: 'Cumulative Registrations',
      data: growthCounts,
      fill: true,
      backgroundColor: 'rgba(14, 165, 233, 0.15)',
      borderColor: 'rgb(14, 165, 233)',
      tension: 0.25,
      borderWidth: 2
    }]
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 font-sans">Business Analytics Reports</h1>
        <p className="text-gray-500 font-medium">Verify premium collections, portfolio balances, user growth, and claims pipelines.</p>
      </div>

      {/* Grid summarizing core financial values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Net Portfolio Balance */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center space-x-4">
          <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
            <TrendingUp className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider font-sans">Net Portfolio Balance</p>
            <p className="text-2xl font-extrabold text-blue-900 mt-1">Rs. {(data.netPortfolioBalance || 0).toLocaleString()}</p>
          </div>
        </div>

        {/* Total Premium Received */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center space-x-4">
          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
            <TrendingUp className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider font-sans">Premium Received</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">Rs. {(data.totalPremiumsCollected || 0).toLocaleString()}</p>
          </div>
        </div>

        {/* Claims Spent */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center space-x-4">
          <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
            <ShieldAlert className="h-6 w-6 text-rose-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider font-sans">Claims Spent / Paid</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-1">Rs. {(data.totalClaimsSpent || 0).toLocaleString()}</p>
          </div>
        </div>

        {/* Active Enrollments */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center space-x-4">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <Users className="h-6 w-6 text-slate-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider font-sans">Active Enrollments</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{data.totalCustomers}</p>
          </div>
        </div>
      </div>

      {/* Charts visualizations grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Policy distribution chart */}
        <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-gray-900 font-sans flex items-center">
            <Award className="h-5 w-5 mr-1.5 text-primary-600" />
            <span>Policy Categories Value Share</span>
          </h2>
          <div className="pt-2 h-[260px] flex items-center justify-center">
            {policyTypes.length === 0 ? (
              <p className="text-gray-500 font-medium text-sm">No active policies found.</p>
            ) : (
              <Bar data={policiesChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            )}
          </div>
        </div>

        {/* Claims statuses Pie Chart */}
        <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-gray-900 font-sans flex items-center">
            <TrendingUp className="h-5 w-5 mr-1.5 text-primary-600" />
            <span>Claims Pipelines Partition</span>
          </h2>
          <div className="pt-2 h-[260px] flex items-center justify-center">
            {claimsLabels.length === 0 ? (
              <p className="text-gray-500 font-medium text-sm">No claims submitted.</p>
            ) : (
              <Pie data={claimsChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            )}
          </div>
        </div>

        {/* Customer growth curve */}
        <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4 lg:col-span-2">
          <h2 className="font-bold text-lg text-gray-900 font-sans">Customer Enrollment Growth Cumulative</h2>
          <div className="pt-2 h-[280px]">
            {growthLabels.length === 0 ? (
              <p className="text-gray-500 font-medium text-sm text-center py-12">No recent growth statistics.</p>
            ) : (
              <Line data={growthChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
