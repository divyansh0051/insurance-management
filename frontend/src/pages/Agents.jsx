import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Search, Loader2, UserPlus, Trash2, UserCheck } from 'lucide-react';

const Agents = () => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Add Agent Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formFields, setFormFields] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState(null);
  const [formSuccess, setFormSuccess] = useState('');

  // Delete Modal State
  const [deleteConfirmAgent, setDeleteConfirmAgent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/agents');
      if (res.data?.success) {
        setAgents(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load agents:', err);
      setError('An error occurred while loading agents list.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormErrors(null);
    setFormSuccess('');
    setSubmitting(true);

    try {
      const res = await apiClient.post('/agents', formFields);
      if (res.data?.success) {
        setFormSuccess('Agent account registered successfully!');
        fetchAgents();
        setTimeout(() => {
          setCreateModalOpen(false);
          setFormFields({ name: '', email: '', password: '' });
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      setFormErrors(err.response?.data?.errors || { general: err.response?.data?.message || 'Failed to create agent' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmAgent) return;
    setDeleting(true);
    try {
      const res = await apiClient.delete(`/agents/${deleteConfirmAgent.id}`);
      if (res.data?.success) {
        setDeleteConfirmAgent(null);
        fetchAgents();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete agent.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredAgents = agents.filter(agent =>
    agent.name.toLowerCase().includes(search.toLowerCase()) ||
    agent.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <UserCheck className="h-8 w-8 text-gray-800" />
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Agents</h1>
        </div>
        <button
          onClick={() => {
            setCreateModalOpen(true);
            setFormErrors(null);
            setFormSuccess('');
          }}
          className="flex items-center space-x-2 bg-[#1d6ce5] hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-lg shadow-sm transition"
        >
          <UserPlus className="h-4 w-4" />
          <span>+ Add Agent</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 rounded-xl shadow-xs border border-gray-200 flex items-center space-x-2">
        <Search className="h-5 w-5 text-gray-400 ml-2" />
        <input
          type="text"
          placeholder="Search agent by name or email..."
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
      ) : filteredAgents.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-gray-200 min-h-[250px] flex flex-col items-center justify-center">
          <UserCheck className="h-12 w-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-700 text-lg">No Agents Found</h3>
          <p className="text-gray-500 text-sm mt-1">Add a new agent account to get started.</p>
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
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6 text-center w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-800">
                {filteredAgents.map((agent, index) => (
                  <tr key={agent.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-bold text-gray-600">{index + 1}</td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">{agent.name}</td>
                    <td className="py-3.5 px-6 text-gray-600">{agent.email}</td>
                    <td className="py-3.5 px-6">
                      <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800">
                        {agent.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <button
                        onClick={() => setDeleteConfirmAgent(agent)}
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

      {/* CREATE AGENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900">Add New Agent</h2>
            {formSuccess && <p className="text-green-600 text-sm font-semibold">{formSuccess}</p>}
            {formErrors?.general && <p className="text-red-600 text-sm font-semibold">{formErrors.general}</p>}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="label-title">Full Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  className="input-field"
                  value={formFields.name}
                  onChange={(e) => setFormFields({ ...formFields, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label-title">Email Address</label>
                <input
                  type="email"
                  name="email"
                  required
                  className="input-field"
                  value={formFields.email}
                  onChange={(e) => setFormFields({ ...formFields, email: e.target.value })}
                />
              </div>
              <div>
                <label className="label-title">Password</label>
                <input
                  type="password"
                  name="password"
                  required
                  className="input-field"
                  value={formFields.password}
                  onChange={(e) => setFormFields({ ...formFields, password: e.target.value })}
                />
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
                  {submitting ? 'Creating...' : 'Add Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmAgent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Delete Agent?</h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete agent account for <span className="font-bold text-gray-900">"{deleteConfirmAgent.name}"</span>?
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmAgent(null)}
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

export default Agents;
