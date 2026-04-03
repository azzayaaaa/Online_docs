import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MoreVertical, 
  Trash2, 
  Edit3, 
  Share2, 
  FileText, 
  Download, 
  Copy, 
  Check,
  Link
} from 'lucide-react';

const DocumentCard = ({ doc, onDelete, onRename }) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCopyLinkSubmenu, setShowCopyLinkSubmenu] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5000/api';

  const copyLink = (role) => {
    const link = `${window.location.origin}/editor/${doc.id}?shared=true&role=${role}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    const token = localStorage.getItem('token');
    window.open(`${API_BASE_URL}/documents/${doc.id}/export/pdf?token=${token}`, '_blank');
    setShowMenu(false);
  };

  return (
    <div 
      className="group relative bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-blue-400 hover:shadow-lg transition-all duration-300 cursor-pointer"
      onClick={() => navigate(`/editor/${doc.id}`)}
    >
      <div className="h-44 bg-gray-50 flex items-center justify-center border-b border-gray-100">
        <FileText className="w-12 h-12 text-blue-100" />
      </div>

      <div className="p-4 flex items-center justify-between bg-white">
        <div className="flex flex-col overflow-hidden">
          <span className="font-medium text-sm text-gray-800 truncate">{doc.title}</span>
          <span className="text-[11px] text-gray-400 mt-1">Opened {new Date(doc.updatedAt).toLocaleDateString()}</span>
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
          className="p-1.5 hover:bg-gray-100 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <MoreVertical className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {showMenu && (
        <>
          <div className="fixed inset-0 z-20" onClick={(e) => { e.stopPropagation(); setShowMenu(false); }} />
          
          <div className="absolute bottom-12 right-4 w-44 bg-white border border-gray-100 shadow-xl rounded-xl py-2 z-30">
            <button 
              onClick={(e) => { e.stopPropagation(); onRename(doc.id, doc.title); setShowMenu(false); }}
              className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors"
            >
              <Edit3 className="w-4 h-4" /> Rename
            </button>

            <div className="relative">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowCopyLinkSubmenu(!showCopyLinkSubmenu); }}
                className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors"
              >
                <Link className="w-4 h-4" /> Copy Link
              </button>
              
              {showCopyLinkSubmenu && (
                <div className="absolute left-full top-0 ml-2 w-40 bg-white border border-gray-100 shadow-xl rounded-lg py-1 z-40">
                  <button 
                    onClick={(e) => { e.stopPropagation(); copyLink('edit'); setShowCopyLinkSubmenu(false); }}
                    className="w-full px-4 py-2 text-left text-xs flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-800 font-medium border-b border-gray-100"
                  >
                    ✏️ Edit Link
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); copyLink('view'); setShowCopyLinkSubmenu(false); }}
                    className="w-full px-4 py-2 text-left text-xs flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-800 font-medium"
                  >
                    👁️ View Link
                  </button>
                </div>
              )}
            </div>

            <button 
              onClick={handleDownload}
              className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>

            <button 
              onClick={(e) => { e.stopPropagation(); setShowMenu(false); }}
              className="w-full px-4 py-2 text-left text-sm flex items-center justify-between hover:bg-gray-50 text-blue-600 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4" /> {copied ? 'Copied!' : 'Shared!'}
              </div>
              {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 text-gray-300" />}
            </button>

            <div className="h-[1px] bg-gray-100 my-1" />
            
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(doc.id); setShowMenu(false); }}
              className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-red-50 text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default DocumentCard;