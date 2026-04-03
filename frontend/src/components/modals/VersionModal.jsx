import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Clock, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const VersionModal = ({ documentId, onClose, onRestore }) => {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState(null);

  useEffect(() => {
    loadVersions();
  }, [documentId]);

  const loadVersions = async () => {
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const { data } = await axios.get(`${baseUrl}/api/documents/${documentId}/versions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVersions(data.versions);
    } catch (error) {
      console.error('Load versions error:', error);
    }
    setLoading(false);
  };

  const handleRestore = async (versionId) => {
    if (!window.confirm('Are you sure you want to restore this version? Current changes will be saved as a new version.')) {
      return;
    }
    
    setRestoringId(versionId);
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      await axios.post(`${baseUrl}/api/documents/${documentId}/versions/${versionId}/restore`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onRestore?.();
      onClose();
    } catch (error) {
      alert('Failed to restore version');
    }
    setRestoringId(null);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Version History</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading versions...</div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Clock size={32} className="mx-auto mb-2 opacity-50" />
              <p>No previous versions</p>
              <p className="text-xs mt-1">Changes are auto-saved periodically</p>
            </div>
          ) : (
            <div className="space-y-3">
              {versions.map((version, index) => (
                <div key={version.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <Clock size={14} className="text-blue-600" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">{version.preview}</div>
                      <div className="text-xs text-gray-500">{formatDate(version.date)}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRestore(version.id)}
                    disabled={restoringId === version.id}
                    className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 disabled:opacity-50"
                  >
                    <RotateCcw size={14} />
                    {restoringId === version.id ? '...' : 'Restore'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            Only the last 50 versions are kept. Each version is auto-saved when you stop typing.
          </p>
        </div>
      </div>
    </div>
  );
};

export default VersionModal;