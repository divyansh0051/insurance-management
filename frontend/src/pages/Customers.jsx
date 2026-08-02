import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Search, Loader2, UserPlus, Edit, Trash2, User, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Pagination State
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Edit / Create Modals
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Forms values
  const [formFields, setFormFields] = useState({
    userId: '',
    name: '',
    dob: '',
    phone: '',
    address: '',
    email: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState(null);
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchCustomers();
  }, [page, search]);

  const fetchCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/customers?page=${page}&limit=${limit}&search=${search}`);
      if (res.data?.success) {
        setCustomers(res.data.data.customers);
        setTotalPages(res.data.data.pagination.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
      setError('An error occurred while loading customer records.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (cust) => {
    setEditingCustomer(cust);
    setFormFields({
      name: cust.name,
      dob: cust.dob ? cust.dob.split('T')[0] : '',
      phone: cust.phone,
      address: cust.address,
      email: cust.email,
    });
    setFormErrors(null);
    setFormSuccess('');
  };

  // Delete Modal State
  const [deleteConfirmCustomer, setDeleteConfirmCustomer] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteClick = (cust) => {
    setDeleteConfirmCustomer(cust);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmCustomer) return;
    setDeleting(true);
    try {
      const res = await apiClient.delete(`/customers/${deleteConfirmCustomer.id}`);
      if (res.data?.success) {
        setDeleteConfirmCustomer(null);
        fetchCustomers();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete customer record.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateClick = () => {
    setCreateModalOpen(true);
    setFormFields({
      userId: '',
      name: '',
      dob: '',
      phone: '',
      address: '',
      email: '',
    });
    setFormErrors(null);
    setFormSuccess('');
  };

  const handleFormInputChange = (e) => {
    setFormFields({
      ...formFields,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormErrors(null);
    setFormSuccess('');
    setFormSubmitting(true);

    try {
      const res = await apiClient.post('/customers', formFields);
      if (res.data?.success) {
        setFormSuccess('Customer profile created successfully!');
        fetchCustomers();
        setTimeout(() => setCreateModalOpen(false), 1200);
      }
    } catch (err) {
      console.error('Create customer failed:', err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed' });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormErrors(null);
    setFormSuccess('');
    setFormSubmitting(true);

    try {
      const res = await apiClient.put(`/customers/${editingCustomer.id}`, formFields);
      if (res.data?.success) {
        setFormSuccess('Customer profile updated successfully!');
        fetchCustomers();
        setTimeout(() => setEditingCustomer(null), 1200);
      }
    } catch (err) {
      console.error('Update customer failed:', err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed' });
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <Users className="h-8 w-8 text-gray-800" />
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Customers</h1>
        </div>
        <button
          onClick={handleCreateClick}
          className="flex items-center space-x-2 bg-[#1d6ce5] hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-lg shadow-sm transition"
        >
          <UserPlus className="h-4 w-4" />
          <span>+ Add Customer</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 rounded-xl shadow-xs border border-gray-200 flex items-center space-x-2">
        <Search className="h-5 w-5 text-gray-400 ml-2" />
        <input
          type="text"
          placeholder="Search customer by name or email..."
          className="w-full bg-transparent border-0 focus:outline-none text-sm font-medium"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {/* Data Table matching Screenshot 4/5 */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-gray-200 min-h-[300px]">
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 font-semibold text-center">
          {error}
        </div>
      ) : customers.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 min-h-[250px] flex flex-col items-center justify-center">
          <User className="h-12 w-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-700 text-lg">No Customers Found</h3>
          <p className="text-gray-500 text-sm mt-1">Add a new customer profile to get started.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1d6ce5] text-white text-sm font-bold tracking-wider">
                  <th className="py-3.5 px-6 w-16">ID</th>
                  <th className="py-3.5 px-6">Name</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Phone</th>
                  <th className="py-3.5 px-6">Address</th>
                  <th className="py-3.5 px-6 text-center w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-800">
                {customers.map((cust, index) => (
                  <tr key={cust.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-bold text-gray-600">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">
                      {cust.name}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {cust.email}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {cust.phone}
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">
                      {cust.address}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(cust)}
                          className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteClick(cust)}
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center space-x-1 shadow-xs transition"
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

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-3 pt-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-sm font-semibold text-gray-600">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* CREATE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900">Add New Customer</h2>
            {formSuccess && <p className="text-green-600 text-sm font-semibold">{formSuccess}</p>}
            {formErrors?.general && <p className="text-red-600 text-sm font-semibold">{formErrors.general}</p>}
            
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-title">User Account ID</label>
                  <input
                    type="text"
                    name="userId"
                    required
                    className="input-field"
                    value={formFields.userId}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.userId && <p className="text-red-500 text-xs mt-1">{formErrors.userId}</p>}
                </div>
                <div>
                  <label className="label-title">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="input-field"
                    value={formFields.name}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
                </div>
                <div>
                  <label className="label-title">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    required
                    className="input-field"
                    value={formFields.email}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
                </div>
                <div>
                  <label className="label-title">Phone</label>
                  <input
                    type="text"
                    name="phone"
                    required
                    className="input-field"
                    value={formFields.phone}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.phone && <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>}
                </div>
                <div>
                  <label className="label-title">Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    required
                    className="input-field"
                    value={formFields.dob}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.dob && <p className="text-red-500 text-xs mt-1">{formErrors.dob}</p>}
                </div>
                <div>
                  <label className="label-title">Address</label>
                  <input
                    type="text"
                    name="address"
                    required
                    className="input-field"
                    value={formFields.address}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.address && <p className="text-red-500 text-xs mt-1">{formErrors.address}</p>}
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
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-[#1d6ce5] text-white rounded-md text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                >
                  {formSubmitting ? 'Saving...' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900">Edit Customer: {editingCustomer.name}</h2>
            {formSuccess && <p className="text-green-600 text-sm font-semibold">{formSuccess}</p>}
            {formErrors?.general && <p className="text-red-600 text-sm font-semibold">{formErrors.general}</p>}
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-title">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="input-field"
                    value={formFields.name}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
                </div>
                <div>
                  <label className="label-title">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    required
                    className="input-field"
                    value={formFields.email}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
                </div>
                <div>
                  <label className="label-title">Phone</label>
                  <input
                    type="text"
                    name="phone"
                    required
                    className="input-field"
                    value={formFields.phone}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.phone && <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>}
                </div>
                <div>
                  <label className="label-title">Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    required
                    className="input-field"
                    value={formFields.dob}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.dob && <p className="text-red-500 text-xs mt-1">{formErrors.dob}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="label-title">Address</label>
                  <input
                    type="text"
                    name="address"
                    required
                    className="input-field"
                    value={formFields.address}
                    onChange={handleFormInputChange}
                  />
                  {formErrors?.address && <p className="text-red-500 text-xs mt-1">{formErrors.address}</p>}
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-[#1d6ce5] text-white rounded-md text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                >
                  {formSubmitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Delete Customer?</h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete customer record for <span className="font-bold text-gray-900">"{deleteConfirmCustomer.name}"</span>? This action cannot be undone.
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmCustomer(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-bold hover:bg-red-700 disabled:opacity-50 flex items-center space-x-2"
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

export default Customers;
