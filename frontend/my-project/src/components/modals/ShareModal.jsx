import React, { useState, useEffect } from 'react';
import { X, Mail, Eye, PenLine, UserPlus } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5000/api';

const ShareModal = ({ documentId, onClose, onShared }) => {
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState('VIEW');
  const [loading, setLoading] = useState(false);
  const [sharedUsers, setSharedUsers] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    loadSharedUsers();
  }, [documentId]);

  const loadSharedUsers = async () => {
    setFetching(true);
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get(`${API_BASE_URL}/documents/${documentId}/shares`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSharedUsers(data.shares || []);
    } catch (error) {
      console.error('Load shares error:', error?.response?.data || error.message || error);
      alert('Failed to load shared users: ' + (error?.response?.data?.error || error.message));
    } finally {
      setFetching(false);
    }
  };

  const handleShare = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE_URL}/documents/${documentId}/shares`, 
        { email, permission },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEmail('');
      loadSharedUsers();
      onShared?.();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to share');
    }
    setLoading(false);
  };

  const removeShare = async (shareId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE_URL}/documents/shares/${shareId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadSharedUsers();
    } catch (error) {
      console.error('Remove share error:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Share document</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-4">
          <div className="flex gap-2 mb-6">
            <div className="flex-1 flex items-center gap-2 border rounded-lg px-3 py-2 bg-gray-50">
              <Mail size={18} className="text-gray-400" />
              <input
                type="email"
                placeholder="Enter email address"
                className="flex-1 outline-none bg-transparent"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <select 
              value={permission} 
              onChange={e => setPermission(e.target.value)}
              className="border rounded-lg px-3 py-2 bg-white"
            >
              <option value="VIEW">Can view</option>
              <option value="EDIT">Can edit</option>
            </select>
            <button
              onClick={handleShare}
              disabled={loading || !email}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? '...' : <UserPlus size={18} />}
            </button>
          </div>
          
          <div>
            <h4 className="text-sm font-medium text-gray-600 mb-3">People with access</h4>
            {fetching ? (
              <div className="text-center py-4 text-gray-400">Loading...</div>
            ) : sharedUsers.length === 0 ? (
              <div className="text-center py-4 text-gray-400">No shared users</div>
            ) : (
              <div className="space-y-2">
                {sharedUsers.map(share => (
                  <div key={share.id} className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        {share.user.email.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{share.user.email}</div>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          {share.permission === 'VIEW' ? <Eye size={12} /> : <PenLine size={12} />}
                          {share.permission === 'VIEW' ? 'View only' : 'Can edit'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => removeShare(share.id)}
                      className="text-red-500 text-sm hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;