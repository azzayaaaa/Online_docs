import React, { useState } from 'react';
import { X, Copy, Check, Eye, Edit3 } from 'lucide-react';

const ShareLinkModal = ({ documentId, docTitle, onClose }) => {
  const [selectedPermission, setSelectedPermission] = useState('view');
  const [copied, setCopied] = useState(false);
  const [copied2, setCopied2] = useState(false);

  const permissions = [
    {
      id: 'view',
      label: 'Viewer',
      description: 'Can view only',
      icon: Eye,
      color: 'text-blue-600',
      bgColor: 'hover:bg-blue-50'
    },
    {
      id: 'edit',
      label: 'Editor',
      description: 'Can edit',
      icon: Edit3,
      color: 'text-emerald-600',
      bgColor: 'hover:bg-emerald-50'
    }
  ];

  const currentPermission = permissions.find(p => p.id === selectedPermission);
  const Icon = currentPermission?.icon || Eye;

  const generateLink = () => {

    const baseUrl = window.location.origin;
    return `${baseUrl}/editor/${documentId}?shared=true&role=${selectedPermission === 'edit' ? 'edit' : 'view'}`;
  };

  const shareLink = generateLink();

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Failed to copy link');
    }
  };

  const copyPermissionText = async () => {
    try {
      const text = `${currentPermission.label} - ${currentPermission.description}`;
      await navigator.clipboard.writeText(text);
      setCopied2(true);
      setTimeout(() => setCopied2(false), 2000);
    } catch {
      alert('Failed to copy');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2 xs:p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 xs:px-6 py-4 xs:py-5 flex items-center justify-between">
          <h2 className="text-base xs:text-lg sm:text-xl font-bold text-gray-900">Share link</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 xs:px-6 py-4 xs:py-6">
          {/* Document title */}
          <div className="mb-6">
            <p className="text-xs xs:text-sm text-gray-500 font-medium uppercase tracking-wide mb-2">Document</p>
            <p className="text-sm xs:text-base font-semibold text-gray-900 truncate">{docTitle}</p>
          </div>

          {/* Permissions Section */}
          <div className="mb-6">
            <p className="text-xs xs:text-sm text-gray-500 font-medium uppercase tracking-wide mb-3">Who can access</p>
            
            <div className="space-y-2">
              {permissions.map((perm) => {
                const PermIcon = perm.icon;
                return (
                  <button
                    key={perm.id}
                    onClick={() => setSelectedPermission(perm.id)}
                    className={`w-full text-left p-3 xs:p-4 rounded-lg border-2 transition-all ${
                      selectedPermission === perm.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex-shrink-0 ${perm.color}`}>
                        <PermIcon size={18} className="xs:w-5 xs:h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm xs:text-base font-semibold text-gray-900">{perm.label}</p>
                        <p className="text-xs xs:text-sm text-gray-500 mt-0.5">{perm.description}</p>
                      </div>
                      {selectedPermission === perm.id && (
                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center mt-0.5">
                          <Check size={14} className="text-white" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Link Section */}
          <div className="mb-6 p-3 xs:p-4 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-xs xs:text-sm text-gray-500 font-medium uppercase tracking-wide mb-3">Share with link</p>
            
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={shareLink}
                readOnly
                className="flex-1 text-xs xs:text-sm px-3 py-2 xs:py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-mono truncate"
              />
              <button
                onClick={copyToClipboard}
                className={`p-2 rounded-lg transition-all font-semibold text-xs xs:text-sm flex items-center gap-1 whitespace-nowrap ${
                  copied
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {copied ? (
                  <>
                    <Check size={16} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={16} /> Copy
                  </>
                )}
              </button>
            </div>

            {/* Permission indicator */}
            <div className="mt-3 p-2.5 xs:p-3 bg-white rounded border border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon size={16} className={`${currentPermission.color} flex-shrink-0`} />
                <div>
                  <p className="text-xs xs:text-sm font-semibold text-gray-900">{currentPermission.label}</p>
                  <p className="text-xs text-gray-500">{currentPermission.description}</p>
                </div>
              </div>
              <button
                onClick={copyPermissionText}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Copy permission level"
              >
                {copied2 ? (
                  <Check size={14} className="text-emerald-600" />
                ) : (
                  <Copy size={14} className="text-gray-400" />
                )}
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="w-full px-4 py-2.5 xs:py-3 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-200 transition-colors font-semibold text-sm xs:text-base"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareLinkModal;
