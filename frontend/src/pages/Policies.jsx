import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Search, Loader2, PlusCircle, FileText, Download, Edit, Trash2, RefreshCw } from 'lucide-react';

const Policies = () => {
  const { user } = useAuth();
  
  const [policies, setPolicies] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals & forms
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [renewModalPolicy, setRenewModalPolicy] = useState(null);
  
  const [formFields, setFormFields] = useState({
    customerId: '',
    policyType: '',
    policyNumber: '',
    premiumAmount: '',
    startDate: '',
    endDate: ''
  });

  const [renewEndDate, setRenewEndDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState(null);
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchPolicies();
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await apiClient.get('/customers');
      const customerList = res.data?.data?.customers || (Array.isArray(res.data?.data) ? res.data.data : []);
      setCustomers(customerList);
    } catch (err) {
      console.error('Failed to load customers for dropdown:', err);
      setCustomers([]);
    }
  };

  const fetchPolicies = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/policies');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setPolicies(res.data.data);
      } else {
        setPolicies([]);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading policies portfolio records.');
      setPolicies([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormFields({
      ...formFields,
      [e.target.name]: e.target.value
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormErrors(null);
    setFormSuccess('');
    setSubmitting(true);

    const payload = {
      ...formFields,
      premiumAmount: parseFloat(formFields.premiumAmount) || 0
    };

    try {
      const res = await apiClient.post('/policies', payload);
      if (res.data?.success) {
        setFormSuccess('Policy issued successfully!');
        fetchPolicies();
        setTimeout(() => {
          setCreateModalOpen(false);
          setFormFields({ customerId: '', policyType: '', policyNumber: '', premiumAmount: '', startDate: '', endDate: '' });
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed to create policy' });
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Modal State
  const [deleteConfirmPolicy, setDeleteConfirmPolicy] = useState(null);
  const [deletingPolicy, setDeletingPolicy] = useState(false);

  const handleDeletePolicy = (pol) => {
    setDeleteConfirmPolicy(pol);
  };

  const handleConfirmDeletePolicy = async () => {
    if (!deleteConfirmPolicy) return;
    setDeletingPolicy(true);
    try {
      const res = await apiClient.delete(`/policies/${deleteConfirmPolicy.id}`);
      if (res.data?.success) {
        setDeleteConfirmPolicy(null);
        fetchPolicies();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete policy.');
    } finally {
      setDeletingPolicy(false);
    }
  };

  const handleDownloadPDF = async (policyId, policyNumber) => {
    try {
      const response = await apiClient.get(`/policies/${policyId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `policy-${policyNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to download policy PDF declaration');
    }
  };

  const filteredPolicies = policies.filter(p => {
    const matchesSearch = (p.policyNumber || '').toLowerCase().includes(search.toLowerCase()) || 
                          (p.policyType || '').toLowerCase().includes(search.toLowerCase()) ||
                          (p.customer?.name || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenCreateModal = () => {
    const today = new Date();
    const nextYear = new Date();
    nextYear.setFullYear(today.getFullYear() + 1);

    const formattedToday = today.toISOString().split('T')[0];
    const formattedNextYear = nextYear.toISOString().split('T')[0];
    const randomPolNum = `POL-${Math.floor(100000 + Math.random() * 900000)}`;
    const customerList = Array.isArray(customers) ? customers : [];

    setFormFields({
      customerId: customerList.length > 0 ? customerList[0].id : '',
      policyType: 'Health Insurance',
      policyNumber: randomPolNum,
      premiumAmount: '12000',
      startDate: formattedToday,
      endDate: formattedNextYear
    });
    setFormErrors(null);
    setFormSuccess('');
    setCreateModalOpen(true);
  };

  const canManage = user?.role === 'ADMIN' || user?.role === 'AGENT';

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <FileText className="h-8 w-8 text-gray-800" />
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Policies</h1>
        </div>
        {canManage && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center space-x-2 bg-[#1d6ce5] hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-lg shadow-sm transition"
          >
            <PlusCircle className="h-4 w-4" />
            <span>+ Issue New Policy</span>
          </button>
        )}
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3 rounded-xl shadow-xs border border-gray-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 flex items-center space-x-2 w-full">
          <Search className="h-5 w-5 text-gray-400 ml-2" />
          <input
            type="text"
            placeholder="Search by policy number, type, or customer name..."
            className="w-full bg-transparent border-0 focus:outline-none text-sm font-medium"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="bg-slate-50 border border-gray-200 text-sm font-semibold rounded-lg px-3 py-2 text-gray-700 focus:outline-none"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="EXPIRED">EXPIRED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {/* Data Table */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-gray-200 min-h-[300px]">
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 font-semibold text-center">
          {error}
        </div>
      ) : filteredPolicies.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 min-h-[250px] flex flex-col items-center justify-center">
          <FileText className="h-12 w-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-700 text-lg">No Policies Found</h3>
          <p className="text-gray-500 text-sm mt-1">Try resetting your search query criteria.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1d6ce5] text-white text-sm font-bold tracking-wider">
                  <th className="py-3.5 px-6 w-16">ID</th>
                  <th className="py-3.5 px-6">Policy Number</th>
                  <th className="py-3.5 px-6">Type</th>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Premium Amount</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-center w-48">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-800">
                {filteredPolicies.map((policy, index) => (
                  <tr key={policy.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-bold text-gray-600">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">
                      {policy.policyNumber}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {policy.policyType}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {policy.customer?.name || 'N/A'}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-gray-800">
                      Rs. {policy.premiumAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        policy.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {policy.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleDownloadPDF(policy.id, policy.policyNumber)}
                          title="Download PDF"
                          className="bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded shadow-xs transition"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {canManage && (
                          <>
                            <button
                              onClick={() => alert(`Editing policy ${policy.policyNumber}`)}
                              className="bg-orange-500 hover:bg-orange-600 text-white px-2.5 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeletePolicy(policy)}
                              className="bg-red-500 hover:bg-red-600 text-white px-2.5 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900">Issue New Policy</h2>
            {formSuccess && <p className="text-green-600 text-sm font-semibold">{formSuccess}</p>}
            {formErrors?.general && <p className="text-red-600 text-sm font-semibold">{formErrors.general}</p>}
            
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-title">Select Customer</label>
                  {customers.length === 0 ? (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-2.5 rounded-md text-xs font-semibold">
                      No registered customers found. Please add a customer on the Customers page first.
                    </div>
                  ) : (
                    <select
                      name="customerId"
                      required
                      className="input-field"
                      value={formFields.customerId}
                      onChange={handleInputChange}
                    >
                      <option value="">-- Select Customer --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.email})
                        </option>
                      ))}
                    </select>
                  )}
                  {formErrors?.customerId && <p className="text-red-500 text-xs mt-1">{formErrors.customerId}</p>}
                </div>
                <div>
                  <label className="label-title">Policy Number</label>
                  <input
                    type="text"
                    name="policyNumber"
                    required
                    className="input-field"
                    value={formFields.policyNumber}
                    onChange={handleInputChange}
                  />
                  {formErrors?.policyNumber && <p className="text-red-500 text-xs mt-1">{formErrors.policyNumber}</p>}
                </div>
                <div>
                  <label className="label-title">Policy Type</label>
                  <input
                    type="text"
                    name="policyType"
                    required
                    className="input-field"
                    value={formFields.policyType}
                    onChange={handleInputChange}
                  />
                  {formErrors?.policyType && <p className="text-red-500 text-xs mt-1">{formErrors.policyType}</p>}
                </div>
                <div>
                  <label className="label-title">Premium Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    name="premiumAmount"
                    required
                    className="input-field"
                    value={formFields.premiumAmount}
                    onChange={handleInputChange}
                  />
                  {formErrors?.premiumAmount && <p className="text-red-500 text-xs mt-1">{formErrors.premiumAmount}</p>}
                </div>
                <div>
                  <label className="label-title">Start Date</label>
                  <input
                    type="date"
                    name="startDate"
                    required
                    className="input-field"
                    value={formFields.startDate}
                    onChange={handleInputChange}
                  />
                  {formErrors?.startDate && <p className="text-red-500 text-xs mt-1">{formErrors.startDate}</p>}
                </div>
                <div>
                  <label className="label-title">End Date</label>
                  <input
                    type="date"
                    name="endDate"
                    required
                    className="input-field"
                    value={formFields.endDate}
                    onChange={handleInputChange}
                  />
                  {formErrors?.endDate && <p className="text-red-500 text-xs mt-1">{formErrors.endDate}</p>}
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#1d6ce5] text-white rounded-md text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Issuing...' : 'Issue Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE POLICY CONFIRMATION MODAL */}
      {deleteConfirmPolicy && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Delete Policy?</h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete policy <span className="font-bold text-gray-900">"{deleteConfirmPolicy.policyNumber}"</span>? This action cannot be undone.
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmPolicy(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePolicy}
                disabled={deletingPolicy}
                className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-bold hover:bg-red-700 disabled:opacity-50 flex items-center space-x-2"
              >
                {deletingPolicy ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Policies;
