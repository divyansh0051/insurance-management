import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Search, Loader2, CreditCard, PlusCircle, Trash2 } from 'lucide-react';

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Policies for selection
  const [policies, setPolicies] = useState([]);

  // Record Payment Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formFields, setFormFields] = useState({ policyId: '', amount: '', paymentStatus: 'PAID' });
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState(null);
  const [formSuccess, setFormSuccess] = useState('');

  // Delete Modal State
  const [deleteConfirmPayment, setDeleteConfirmPayment] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchPayments();
    fetchPolicies();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/payments');
      if (res.data?.success) {
        setPayments(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load payments:', err);
      setError('An error occurred while loading payment records.');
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

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormErrors(null);
    setFormSuccess('');
    setSubmitting(true);

    const payload = {
      policyId: formFields.policyId,
      amount: parseFloat(formFields.amount) || 0,
      paymentStatus: formFields.paymentStatus
    };

    try {
      const res = await apiClient.post('/payments', payload);
      if (res.data?.success) {
        setFormSuccess('Payment recorded successfully!');
        fetchPayments();
        setTimeout(() => {
          setCreateModalOpen(false);
          setFormFields({ policyId: '', amount: '', paymentStatus: 'PAID' });
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed to record payment' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmPayment) return;
    setDeleting(true);
    try {
      const res = await apiClient.delete(`/payments/${deleteConfirmPayment.id}`);
      if (res.data?.success) {
        setDeleteConfirmPayment(null);
        fetchPayments();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete payment record.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredPayments = payments.filter(pmt =>
    pmt.policy?.policyNumber?.toLowerCase().includes(search.toLowerCase()) ||
    pmt.policy?.customer?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <CreditCard className="h-8 w-8 text-gray-800" />
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Payments</h1>
        </div>
        <button
          onClick={() => {
            setCreateModalOpen(true);
            setFormErrors(null);
            setFormSuccess('');
          }}
          className="flex items-center space-x-2 bg-[#1d6ce5] hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-lg shadow-sm transition"
        >
          <PlusCircle className="h-4 w-4" />
          <span>+ Record Payment</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 rounded-xl shadow-xs border border-gray-200 flex items-center space-x-2">
        <Search className="h-5 w-5 text-gray-400 ml-2" />
        <input
          type="text"
          placeholder="Search payment by policy number or customer..."
          className="w-full bg-transparent border-0 focus:outline-none text-sm font-medium"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-gray-200 min-h-[300px]">
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 font-semibold text-center">
          {error}
        </div>
      ) : filteredPayments.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 min-h-[250px] flex flex-col items-center justify-center">
          <CreditCard className="h-12 w-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-700 text-lg">No Payments Found</h3>
          <p className="text-gray-500 text-sm mt-1">Record a new payment transaction to get started.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1d6ce5] text-white text-sm font-bold tracking-wider">
                  <th className="py-3.5 px-6 w-16">ID</th>
                  <th className="py-3.5 px-6">Policy Number</th>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-center w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-800">
                {filteredPayments.map((pmt, index) => (
                  <tr key={pmt.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-bold text-gray-600">{index + 1}</td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">{pmt.policy?.policyNumber || 'N/A'}</td>
                    <td className="py-3.5 px-6 text-gray-600">{pmt.policy?.customer?.name || 'N/A'}</td>
                    <td className="py-3.5 px-6 font-bold text-gray-900">Rs. {pmt.amount?.toLocaleString()}</td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {pmt.paymentDate ? new Date(pmt.paymentDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        pmt.paymentStatus === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {pmt.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <button
                        onClick={() => setDeleteConfirmPayment(pmt)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center space-x-1 mx-auto shadow-xs transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE PAYMENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900">Record Payment</h2>
            {formSuccess && <p className="text-green-600 text-sm font-semibold">{formSuccess}</p>}
            {formErrors?.general && <p className="text-red-600 text-sm font-semibold">{formErrors.general}</p>}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="label-title">Select Policy</label>
                <select
                  name="policyId"
                  required
                  className="input-field"
                  value={formFields.policyId}
                  onChange={(e) => setFormFields({ ...formFields, policyId: e.target.value })}
                >
                  <option value="">-- Choose Policy --</option>
                  {policies.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.policyNumber} ({p.customer?.name || 'No Customer'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-title">Payment Amount (Rs.)</label>
                <input
                  type="number"
                  name="amount"
                  required
                  step="0.01"
                  className="input-field"
                  value={formFields.amount}
                  onChange={(e) => setFormFields({ ...formFields, amount: e.target.value })}
                />
              </div>

              <div>
                <label className="label-title">Status</label>
                <select
                  name="paymentStatus"
                  className="input-field"
                  value={formFields.paymentStatus}
                  onChange={(e) => setFormFields({ ...formFields, paymentStatus: e.target.value })}
                >
                  <option value="PAID">PAID</option>
                  <option value="PENDING">PENDING</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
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
                  {submitting ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmPayment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Delete Payment?</h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete this payment record of <span className="font-bold text-gray-900">Rs. {deleteConfirmPayment.amount}</span>?
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmPayment(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-bold hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
