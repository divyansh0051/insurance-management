import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/axios';
import { Loader2, Upload, File, FileText, Check, AlertTriangle, Download } from 'lucide-react';

const Documents = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Custom query parameters (e.g. from Customers view redirect)
  const queryCustomerId = searchParams.get('customer');
  
  // Active Customer ID: customerId from Auth context if CUSTOMER, else selected/query ID
  const activeCustomerId = user.role === 'CUSTOMER' ? user.customerId : queryCustomerId;

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Upload state
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  
  // Custom ID upload pre-selection for admin/agents
  const [selectedCustomerId, setSelectedCustomerId] = useState(activeCustomerId || '');
  const [customersList, setCustomersList] = useState([]); // List to choose if admin/agent

  // OCR results overlay hooks
  const [ocrResult, setOcrResult] = useState(null);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  useEffect(() => {
    if (activeCustomerId) {
      fetchDocuments(activeCustomerId);
    }
    if (['ADMIN', 'AGENT'].includes(user.role)) {
      fetchCustomers();
    }
  }, [activeCustomerId]);

  const fetchCustomers = async () => {
    try {
      const res = await apiClient.get('/customers?limit=100');
      if (res.data?.success) {
        setCustomersList(res.data.data.customers);
      }
    } catch (err) {
      console.error('Failed to load customers selector:', err);
    }
  };

  const fetchDocuments = async (customerId) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/customers/${customerId}/documents`);
      if (res.data?.success) {
        setDocuments(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading uploaded documents folders.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerSelectorChange = (e) => {
    const custId = e.target.value;
    setSelectedCustomerId(custId);
    if (custId) {
      fetchDocuments(custId);
    } else {
      setDocuments([]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadError('');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    const targetId = user.role === 'CUSTOMER' ? user.customerId : selectedCustomerId;
    if (!targetId) {
      setUploadError('Please select a customer profile first.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setOcrResult(null);

    const formData = new FormData();
    formData.append('document', file);

    try {
      const res = await apiClient.post(`/customers/${targetId}/documents`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data?.success) {
        setFile(null);
        // Clear input element
        document.getElementById('file-input').value = '';
        fetchDocuments(targetId);

        // OCR results handler
        if (res.data.data?.ocr) {
          setOcrResult({
            customerId: targetId,
            ocr: res.data.data.ocr,
          });
        }
      }
    } catch (err) {
      console.error(err);
      setUploadError(err.response?.data?.message || 'File upload failed. Limits: 5MB Max (PDF/JPG/PNG only)');
    } finally {
      setUploading(false);
    }
  };

  // Perform OCR apply profile updates
  const handleApplyOcrData = async () => {
    if (!ocrResult) return;
    setUpdatingProfile(true);

    const { extracted } = ocrResult.ocr;
    const updatePayload = {};
    if (extracted.name) updatePayload.name = extracted.name;
    if (extracted.dob) {
      // Parse DD/MM/YYYY or similar date schemas into ISO formats
      const cleanDob = new Date(extracted.dob);
      if (!isNaN(cleanDob.getTime())) {
        updatePayload.dob = cleanDob.toISOString();
      }
    }
    // phone & address don't come directly from ID scanner generally, but if customized we can apply

    try {
      const res = await apiClient.put(`/customers/${ocrResult.customerId}`, updatePayload);
      if (res.data?.success) {
        alert('Customer profile details pre-filled and confirmed!');
        setOcrResult(null);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to automatically apply credentials: ' + (err.response?.data?.message || 'Verification Error'));
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleDownload = async (docId, fileName) => {
    try {
      const res = await apiClient.get(`/documents/${docId}`, {
        responseType: 'blob',
      });
      const fileBlob = new Blob([res.data]);
      const fileURL = URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = fileURL;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('File retrieval query failed:', err);
      alert('Could not download document file.');
    }
  };

  const hasActiveCustomer = user.role === 'CUSTOMER' || selectedCustomerId;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Documents Hub</h1>
        <p className="text-gray-500 font-medium">Upload user identity proofs and certificates with OCR Scanner integrations helper.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload widget */}
        <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4 lg:col-span-1 h-fit">
          <h2 className="font-bold text-lg text-gray-900 border-b border-gray-50 pb-2">Upload Document</h2>
          
          {uploadError && (
            <div className="bg-red-50 text-red-700 p-3 rounded text-xs font-semibold flex items-center">
              <AlertTriangle className="h-4 w-4 mr-1.5 flex-shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {/* Customer selector (only for Admin/Agent) */}
            {['ADMIN', 'AGENT'].includes(user.role) && (
              <div>
                <label className="label-title">Select Customer Profile</label>
                <select
                  required
                  className="input-field mt-1"
                  value={selectedCustomerId}
                  onChange={handleCustomerSelectorChange}
                >
                  <option value="">-- Choose Customer --</option>
                  {customersList.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="label-title">Document File (Max 5MB)</label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-primary-500 transition duration-150 relative">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="file-input" className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                      <span>Choose a file</span>
                      <input
                        id="file-input"
                        name="document"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        required
                        className="sr-only"
                        onChange={handleFileChange}
                      />
                    </label>
                    <p className="pl-1">or drag & drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PDF, PNG, JPG up to 5MB</p>
                </div>
              </div>
            </div>

            {file && (
              <div className="bg-primary-50 text-primary-800 p-3 rounded text-xs flex justify-between items-center border border-primary-100 font-semibold font-sans">
                <span className="truncate">{file.name}</span>
                <span className="text-gray-450 text-[10px]">({(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || !file || (!['CUSTOMER'].includes(user.role) && !selectedCustomerId)}
              className="group w-full flex justify-center py-2.5 px-4 font-semibold text-sm hover:cursor-pointer rounded-md text-white bg-primary-600 hover:bg-primary-700 transition duration-150 disabled:bg-primary-300 disabled:cursor-not-allowed shadow-md"
            >
              {uploading ? 'Processing File & Scanning OCR...' : 'Upload File'}
            </button>
          </form>

          {/* OCR results preview overlay */}
          {ocrResult && (
            <div className="mt-6 border-t border-gray-150 pt-4 space-y-3 bg-sky-50/50 p-3 rounded-lg border border-sky-100">
              <h3 className="font-bold text-sm text-sky-900 flex items-center">
                <Check className="h-4.5 w-4.5 mr-1 text-green-600" />
                <span>Extracted Identity Details</span>
              </h3>
              
              <div className="text-xs space-y-2 text-gray-700 font-sans">
                <p><span className="font-bold text-gray-900">Extracted Name:</span> {ocrResult.ocr.extracted.name || 'Not Detected'}</p>
                <p><span className="font-bold text-gray-900">Extracted DOB:</span> {ocrResult.ocr.extracted.dob || 'Not Detected'}</p>
                <p><span className="font-bold text-gray-900">Document ID:</span> {ocrResult.ocr.extracted.idNumber || 'Not Detected'}</p>
              </div>

              {(ocrResult.ocr.extracted.name || ocrResult.ocr.extracted.dob) && (
                <button
                  onClick={handleApplyOcrData}
                  disabled={updatingProfile}
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold py-1.5 rounded transition mt-2 shadow"
                >
                  {updatingProfile ? 'Applying...' : 'Confirm & Pre-fill Profile Details'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Directory listing pane */}
        <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h2 className="font-bold text-lg text-gray-900">Cabinet Directory Files</h2>
          </div>

          {!hasActiveCustomer ? (
            <div className="text-center p-12 flex flex-col items-center">
              <File className="h-12 w-12 text-gray-300 mb-4" />
              <h3 className="font-bold text-gray-750 text-sm">Please select a customer profile to view uploaded documents.</h3>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200">
              <p className="font-semibold text-center">{error}</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center p-12 flex flex-col items-center justify-center min-h-[200px]">
              <FileText className="h-12 w-12 text-gray-300 mb-4" />
              <h3 className="font-bold text-gray-700 text-lg">No documents uploaded</h3>
              <p className="text-gray-500 font-medium mt-1">Upload files like identification cards to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {documents.map((doc) => (
                <div key={doc.id} className="p-3 bg-gray-50 hover:bg-gray-100 rounded border border-gray-150 flex justify-between items-center transition">
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary-50 p-2 rounded">
                      <File className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 line-clamp-1">{doc.fileName}</p>
                      <p className="text-xs text-gray-500 font-medium font-sans">Uploaded on {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDownload(doc.id, doc.fileName)}
                    className="inline-flex items-center text-primary-600 hover:text-primary-700 text-xs font-semibold py-1 px-2 border border-primary-200 bg-white rounded shadow-xs"
                    title="Download document file"
                  >
                    <Download className="h-3.5 w-3.5 mr-0.5" />
                    <span>Download</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Documents;
