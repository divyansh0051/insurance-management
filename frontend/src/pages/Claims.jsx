import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Loader2, ClipboardList, PlusCircle, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';

const Claims = () => {
  const { user } = useAuth();
  
  const [claims, setClaims] = useState([]);
  const [policies, setPolicies] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Claim form fields
  const [formFields, setFormFields] = useState({
    policyId: '',
    claimAmount: '',
    reason: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState(null);
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchClaims();
    fetchPolicies();
  }, []);

  const fetchClaims = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/claims');
      if (res.data?.success) {
        setClaims(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while fetching claims records.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      const res = await apiClient.get('/policies');
      if (res.data?.success) {
        setPolicies(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load policies:', err);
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

    if (!formFields.policyId) {
      setFormErrors({ policyId: 'Please select a policy' });
      setSubmitting(false);
      return;
    }

    const payload = {
      policyId: formFields.policyId,
      claimAmount: parseFloat(formFields.claimAmount) || 0,
      reason: formFields.reason
    };

    try {
      const res = await apiClient.post('/claims', payload);
      if (res.data?.success) {
        setFormSuccess('Claim registered successfully!');
        fetchClaims();
        setFormFields({ policyId: '', claimAmount: '', reason: '' });
        setTimeout(() => setFormSuccess(''), 2000);
      }
    } catch (err) {
      console.error(err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed to file claim' });
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Modal State
  const [deleteConfirmClaim, setDeleteConfirmClaim] = useState(null);
  const [deletingClaim, setDeletingClaim] = useState(false);

  const handleDeleteClaim = (claim) => {
    setDeleteConfirmClaim(claim);
  };

  const handleConfirmDeleteClaim = async () => {
    if (!deleteConfirmClaim) return;
    setDeletingClaim(true);
    try {
      const res = await apiClient.delete(`/claims/${deleteConfirmClaim.id}`);
      if (res.data?.success) {
        setDeleteConfirmClaim(null);
        fetchClaims();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete claim');
    } finally {
      setDeletingClaim(false);
    }
  };

  const handleApproveClaim = async (claimId) => {
    try {
      const res = await apiClient.put(`/claims/${claimId}/approve`);
      if (res.data?.success) {
        fetchClaims();
      }
    } catch (err) {
      console.error('Failed to approve claim:', err);
      alert(err.response?.data?.message || 'Failed to approve claim');
    }
  };

  const handleRejectClaim = async (claimId) => {
    try {
      const res = await apiClient.put(`/claims/${claimId}/reject`);
      if (res.data?.success) {
        fetchClaims();
      }
    } catch (err) {
      console.error('Failed to reject claim:', err);
      alert(err.response?.data?.message || 'Failed to reject claim');
    }
  };

  const canManage = user?.role === 'ADMIN' || user?.role === 'AGENT';

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="text-center sm:text-left">
        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Claims</h1>
      </div>

      {/* Quick Add Claim Form Box (Matching Screenshot 2 layout) */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-xs max-w-4xl space-y-4">
        {formSuccess && <p className="text-green-600 font-bold text-sm">{formSuccess}</p>}
        {formErrors?.general && <p className="text-red-600 font-bold text-sm">{formErrors.general}</p>}

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Policy Selector Dropdown */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Select Policy</label>
              <select
                name="policyId"
                className="w-full rounded-md border-gray-300 shadow-xs focus:border-blue-500 focus:ring-blue-500 text-sm p-2.5 border font-medium"
                value={formFields.policyId}
                onChange={handleInputChange}
              >
                <option value="">Select Policy</option>
                {policies.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.policyNumber} ({p.policyType})
                  </option>
                ))}
              </select>
              {formErrors?.policyId && <p className="text-red-500 text-xs mt-1 font-semibold">{formErrors.policyId}</p>}
            </div>

            {/* Claim Amount Input */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Amount</label>
              <input
                type="number"
                step="0.01"
                name="claimAmount"
                required
                className="w-full rounded-md border-gray-300 shadow-xs focus:border-blue-500 focus:ring-blue-500 text-sm p-2.5 border font-medium"
                value={formFields.claimAmount}
                onChange={handleInputChange}
              />
              {formErrors?.claimAmount && <p className="text-red-500 text-xs mt-1 font-semibold">{formErrors.claimAmount}</p>}
            </div>

            {/* Reason Details */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Reason</label>
              <input
                type="text"
                name="reason"
                required
                className="w-full rounded-md border-gray-300 shadow-xs focus:border-blue-500 focus:ring-blue-500 text-sm p-2.5 border font-medium"
                value={formFields.reason}
                onChange={handleInputChange}
              />
              {formErrors?.reason && <p className="text-red-500 text-xs mt-1 font-semibold">{formErrors.reason}</p>}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#1d6ce5] hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-lg shadow-sm text-sm transition"
            >
              {submitting ? 'Submitting...' : 'Add Claim'}
            </button>
          </div>
        </form>
      </div>

      {/* Claims Data Table (Matching Screenshot 2) */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-gray-200 min-h-[250px]">
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 font-semibold text-center">
          {error}
        </div>
      ) : claims.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 min-h-[200px] flex flex-col items-center justify-center">
          <ClipboardList className="h-12 w-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-700 text-lg">No Claims Logged</h3>
          <p className="text-gray-500 text-sm mt-1">Use the form above to add a new claim record.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1d6ce5] text-white text-sm font-bold tracking-wider">
                  <th className="py-3.5 px-6 w-16">ID</th>
                  <th className="py-3.5 px-6">Policy</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Reason</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-center w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-800">
                {claims.map((claim, index) => (
                  <tr key={claim.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-bold text-gray-600">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">
                      {claim.policy?.policyNumber || 'N/A'}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-gray-800">
                      Rs. {claim.claimAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {claim.reason}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        claim.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        claim.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {claim.status === 'SUBMITTED' ? 'Pending' : claim.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        {canManage && (claim.status === 'SUBMITTED' || claim.status === 'Pending') && (
                          <>
                            <button
                              onClick={() => handleApproveClaim(claim.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => handleRejectClaim(claim.id)}
                              className="bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDeleteClaim(claim)}
                          className="bg-gray-500 hover:bg-gray-600 text-white px-2.5 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                          title="Delete Claim"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DELETE CLAIM CONFIRMATION MODAL */}
      {deleteConfirmClaim && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Delete Claim?</h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete this claim record? This action cannot be undone.
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmClaim(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteClaim}
                disabled={deletingClaim}
                className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-bold hover:bg-red-700 disabled:opacity-50 flex items-center space-x-2"
              >
                {deletingClaim ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Claims;
