import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Table } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import Collaboration from '@tiptap/extension-collaboration';
import axios from 'axios';
import { 
  ArrowLeft, Share2, History, CheckCircle2, Lock, Save, 
  Type, Info, ChevronDown, FilePlus, Printer, Download, 
  Trash2, Copy, Settings, FileText, User, Bell, LogOut, X, Shield
} from 'lucide-react';

import Toolbar from './components/Editor/Toolbar';
import useYjs from '../../hooks/useYjs';
import SyncStatus from './components/Editor/SyncStatus';
import LiveAvatars from './components/Editor/LiveAvatars';
import CollaborativeCursor from './components/Editor/CollaborativeCursor';
import VersionModal from '../../components/modals/VersionModal';

const getRandomColor = (id) => {
  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
  const numId = typeof id === 'string' ? id.length : (id || 0);
  return colors[numId % colors.length];
};

const EditorPage = () => {
  const { docId } = useParams();
  const navigate = useNavigate();
  const fileMenuRef = useRef(null);
  const searchParams = new URLSearchParams(window.location.search);
  
  const isShared = searchParams.get('shared') === 'true';
  const sharedRole = searchParams.get('role') || 'view';
  
  const [docTitle, setDocTitle] = useState("Untitled Document");
  const [isSaving, setIsSaving] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [permission, setPermission] = useState('EDIT');
  const [showFileMenu, setShowFileMenu] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [activeUsers, setActiveUsers] = useState([]);

  const token = localStorage.getItem('token');
  const profileMenuRef = useRef(null);
  const API_BASE_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5000/api';

  const user = useMemo(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user'));
      if (savedUser) {
        const id = savedUser.id || savedUser._id || Math.floor(Math.random() * 1000);
        return { 
          ...savedUser, 
          id, 
          name: savedUser.username || "User", 
          color: getRandomColor(id) 
        };
      }
      return { id: Math.floor(Math.random() * 1000), name: "Guest", color: "#3b82f6" };
    } catch (e) {
      return { id: 1, name: "Guest", color: "#3b82f6" };
    }
  }, []);

  const { ydoc, provider, status, connected, ready } = useYjs({
    docId,
    wsUrl: import.meta.env.VITE_WS_URL || 'ws://localhost:5000',
    user
  });

  const isEditable = useMemo(() => permission === 'EDIT', [permission]);

  // Extensions - WITHOUT CollaborationCursor plugin
  const extensions = useMemo(() => {
    return [
      StarterKit.configure({ history: false }),
      TextStyle, 
      Color,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Бичиж эхэлнэ үү...' }),
      Image.configure({ inline: false }),
      Table.configure({ resizable: true }),
      TableRow, 
      TableHeader, 
      TableCell,
      ...(ready && connected && status === 'connected' && ydoc && provider ? [
        Collaboration.configure({ document: ydoc, field: 'content' })
      ] : []),
    ];
  }, [ready, connected, status, ydoc, provider]);

  const editor = useEditor({
    extensions,
    immediatelyRender: false,
    autofocus: ready ? 'end' : false,
    editable: ready && isEditable,
    onUpdate: ({ editor }) => {
      setIsSaving(true);
      const text = editor.getText();
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      setCharCount(text.length);
      setTimeout(() => setIsSaving(false), 800);
    },
  }, [ready, extensions, isEditable]);

  // Awareness Logic
  useEffect(() => {
    if (provider?.awareness) {
      const updateUsers = () => {
        const states = provider.awareness.getStates();
        const users = Array.from(states.values()).map(s => s.user).filter(Boolean);
        setActiveUsers(users);
      };
      updateUsers();
      provider.awareness.on('change', updateUsers);
      return () => provider.awareness.off('change', updateUsers);
    }
  }, [provider]);

  // Fetch Doc Info
  useEffect(() => {
    const fetchDoc = async () => {
      if (!docId) return;
      try {
        const currentToken = isShared ? null : token;
        const res = await axios.get(`${API_BASE_URL}/documents/${docId}`, { 
          headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : {},
          params: { shared: isShared }
        });
        setDocTitle(res.data.document.title || "Untitled Document");
        if (isShared) {
          setPermission(sharedRole === 'edit' ? 'EDIT' : 'VIEW');
        } else {
          setPermission(res.data.document.ownerId === user.id ? 'EDIT' : 'VIEW');
        }
      } catch (err) {
        if (err.response?.status === 404) navigate('/dashboard');
      }
    };
    fetchDoc();
  }, [docId, user.id, isShared, sharedRole]);

  // Cleanup file menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(event.target)) {
        setShowFileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup profile menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth', { replace: true });
  };

  const handleDeleteAccount = async () => {
    try {
      await axios.delete(`${API_BASE_URL}/users/delete-account`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/auth', { replace: true });
    } catch (err) {
      console.error('Delete account error:', err);
      alert('Failed to delete account');
    }
  };

  const handleUpdateUsername = async () => {
    if (!newUsername.trim()) return;
    try {
      setSettingsLoading(true);
      await axios.put(`${API_BASE_URL}/users/update-profile`, { username: newUsername }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const updatedUser = { ...user, username: newUsername };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setNewUsername('');
      setSettingsMessage('✅ Username updated successfully');
      setTimeout(() => setSettingsMessage(''), 3000);
    } catch (err) {
      setSettingsMessage('❌ Failed to update username');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      setSettingsMessage('❌ Please fill all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSettingsMessage('❌ New passwords do not match');
      return;
    }
    try {
      setSettingsLoading(true);
      await axios.put(`${API_BASE_URL}/users/change-password`, { 
        oldPassword, 
        newPassword 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSettingsMessage('✅ Password changed successfully');
      setTimeout(() => setSettingsMessage(''), 3000);
    } catch (err) {
      setSettingsMessage('❌ Failed to change password');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleDuplicate = async () => {
    try {
      setIsSaving(true);
      const res = await axios.post(`${API_BASE_URL}/documents/${docId}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/editor/${res.data.document.id}`);
      setIsSaving(false);
    } catch (err) {
      setIsSaving(false);
    }
  };

  const handleTitleChange = async (newTitle) => {
    setDocTitle(newTitle);
    if (!isShared && isEditable) {
      try {
        await axios.patch(`${API_BASE_URL}/documents/${docId}`, { title: newTitle }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Failed to sync title");
      }
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsSaving(true);
      const res = await axios.get(`${API_BASE_URL}/documents/${docId}/export/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${docTitle || 'document'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      setIsSaving(false);
    } catch (err) {
      console.error("PDF export failed:", err);
      setIsSaving(false);
    }
  };

  const generateShareLink = (role) => {
    const url = `${window.location.origin}/editor/${docId}?shared=true&role=${role}`;
    setShareLink(url);
    navigator.clipboard.writeText(url).then(() => {
      setCopyStatus(`✅ ${role === 'view' ? 'View Only' : 'Edit'} link copied!`);
      setTimeout(() => setCopyStatus(''), 2000);
    }).catch(() => {
      setCopyStatus('Copy failed');
    });
  };

  if (!ready) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F8F9FA] gap-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-100 rounded-full"></div>
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
        </div>
        <div className="text-center">
          <p className="text-gray-800 font-bold text-lg">Холболт тогтоож байна</p>
          <p className="text-gray-400 text-xs mt-1 uppercase tracking-widest font-medium">Collaborative environment loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#F2F3F5] overflow-hidden font-sans">
      <header className="sticky top-0 bg-white border-b border-gray-200 z-40 px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-4 h-12">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button onClick={() => navigate('/dashboard')} className="p-2.5 hover:bg-gray-100 rounded-xl transition-all group">
              <ArrowLeft size={20} className="text-gray-600 group-hover:-translate-x-1 transition-transform" />
            </button>
            
            <div className="flex items-center gap-4 flex-1 min-w-0" ref={fileMenuRef}>
              <button onClick={() => setShowFileMenu(!showFileMenu)} className="text-[10px] font-bold text-gray-400 hover:text-blue-600 uppercase tracking-widest flex items-center gap-1">
                File <ChevronDown size={10} />
              </button>
              {showFileMenu && (
                <div className="absolute top-full left-10 mt-2 w-52 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                  <button onClick={handleDuplicate} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-3"><Copy size={16}/> Duplicate</button>
                  <button onClick={handleExportPDF} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-3"><Download size={16}/> Export PDF</button>
                  <button onClick={() => window.print()} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-3"><Printer size={16}/> Print</button>
                  <button className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium"><Trash2 size={16}/> Delete</button>
                </div>
              )}
              {!isEditable && <span className="text-[9px] text-white font-black px-2 py-0.5 bg-amber-500 rounded-md flex items-center gap-1"><Lock size={10} /> VIEW ONLY</span>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <LiveAvatars provider={provider} />
            <SyncStatus status={status} isSaving={isSaving} />
            <button onClick={handleExportPDF} disabled={isSaving} className="bg-transparent border-2 border-gray-300 hover:border-green-500 hover:bg-green-50 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50">
              <Download size={18} /> Export PDF
            </button>
            <button onClick={() => setShowShareModal(true)} className="bg-transparent border-2 border-gray-300 hover:border-blue-500 hover:bg-blue-50 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95">
              <Share2 size={18} /> Share
            </button>
            <div className="relative" ref={profileMenuRef}>
              <button 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-lg transition-all hover:ring-2 hover:ring-gray-300 active:scale-95"
                style={{ backgroundColor: user.color }}
                title={user.name}
              >
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </button>
              {showProfileMenu && (
                <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="font-bold text-gray-800">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                  <button onClick={() => navigate('/dashboard')} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-3">
                    <FileText size={16}/> Dashboard
                  </button>
                  <button onClick={() => {setShowSettingsModal(true); setShowProfileMenu(false);}} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-3">
                    <User size={16}/> Profile Settings
                  </button>
                  <div className="border-t border-gray-100 my-1"></div>
                  <button onClick={handleLogout} className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium">
                    <LogOut size={16}/> Logout
                  </button>
                  <button onClick={() => setShowDeleteModal(true)} className="w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-3 font-bold">
                    <Trash2 size={16}/> Delete Account
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="mt-3 border-t border-gray-100 pt-2.5">
          {editor && <Toolbar editor={editor} isEditable={isEditable} />}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pt-10 pb-32 bg-[#F8F9FA] relative custom-scrollbar">
        <div className="max-w-5xl mx-auto px-6">
          <div className="bg-white shadow-sm min-h-[1056px] p-20 border border-gray-100 relative rounded-sm">
            {editor && provider?.doc && ready ? (
              <div key={`editor-${ready}`} className="prose prose-blue max-w-none">
                <CollaborativeCursor provider={provider} />
                <EditorContent editor={editor} />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-60 gap-4">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-gray-400 font-bold text-[10px] uppercase tracking-[0.3em]">Initializing Editor</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="h-12 bg-white border-t border-gray-200 fixed bottom-0 left-0 right-0 z-30 px-8 flex items-center justify-between">
        <div className="flex items-center gap-8 text-[11px] text-gray-400 font-bold uppercase tracking-widest">
          <div className="flex items-center gap-2.5">
            <Type size={14} className="text-blue-500" /> 
            <span>{wordCount} Words</span>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5 bg-blue-50/50 px-4 py-1.5 rounded-full">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="text-blue-700 text-[11px] font-black uppercase">{activeUsers.length} Users Active</span>
          </div>
          <div className="flex items-center gap-3 min-w-[120px] justify-end">
            {isSaving ? (
              <div className="text-amber-500 flex items-center gap-2 text-[11px] font-black italic animate-pulse"><Save size={14} /> SAVING...</div>
            ) : (
              <div className="text-emerald-500 flex items-center gap-2 text-[11px] font-black"><CheckCircle2 size={14} /> CLOUD SYNCED</div>
            )}
          </div>
        </div>
      </footer>

      {showShareModal && (
        <div className="fixed inset-0 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Share Document</h2>
            
            <div className="space-y-3 mb-8">
              <button
                onClick={() => generateShareLink('view')}
                className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all text-left"
              >
                <p className="font-semibold text-gray-800"> View Only</p>
                <p className="text-sm text-gray-500">Recipients can only read</p>
              </button>

              <button
                onClick={() => generateShareLink('edit')}
                className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-all text-left"
              >
                <p className="font-semibold text-gray-800"> Can Edit</p>
                <p className="text-sm text-gray-500">Recipients can read and edit</p>
              </button>
            </div>

            {shareLink && (
              <div className="bg-gray-50 p-4 rounded-xl mb-6">
                <p className="text-xs text-gray-500 mb-2">Share link:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={shareLink}
                    readOnly
                    className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(shareLink);
                      setCopyStatus('Copied!');
                      setTimeout(() => setCopyStatus(''), 2000);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all"
                  >
                    Copy
                  </button>
                </div>
                {copyStatus && <p className="text-xs text-green-600 mt-2">{copyStatus}</p>}
              </div>
            )}

            <button
              onClick={() => {
                setShowShareModal(false);
                setShareLink('');
                setCopyStatus('');
              }}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}
      {showVersionModal && <VersionModal documentId={docId} onClose={() => setShowVersionModal(false)} />}

      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowSettingsModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl md:max-w-4xl max-h-[85vh] shadow-2xl flex flex-col md:flex-row overflow-hidden" onClick={e => e.stopPropagation()}>
            
            <aside className="w-full md:w-56 bg-gray-50 border-b md:border-b-0 md:border-r p-4 md:p-6 flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible md:overflow-y-auto">
              <h3 className="text-lg md:text-xl font-bold text-gray-800 mb-0 md:mb-6 px-2 whitespace-nowrap">Settings</h3>
              <button 
                onClick={() => setSettingsTab('profile')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap flex-shrink-0 md:flex-shrink ${
                  settingsTab === 'profile' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <User size={18} /> Profile
              </button>
              <button 
                onClick={() => setSettingsTab('security')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap flex-shrink-0 md:flex-shrink ${
                  settingsTab === 'security' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Shield size={18} /> Security
              </button>
            </aside>

            <div className="flex-1 p-6 md:p-10 relative overflow-y-auto">
              <button onClick={() => setShowSettingsModal(false)} className="absolute top-4 right-4 md:top-6 md:right-6 p-2 hover:bg-gray-100 rounded-full z-10">
                <X size={20} />
              </button>

              {/* Profile Tab */}
              {settingsTab === 'profile' && (
                <div>
                  <h4 className="text-xl md:text-2xl font-bold mb-6 pr-8">Profile Details</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl text-sm md:text-base ${settingsMessage.includes('✅') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div>
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 gap-2">
                        <label className="text-xs md:text-sm font-bold text-gray-400 uppercase tracking-widest">Username</label>
                        <button 
                          onClick={handleUpdateUsername}
                          disabled={settingsLoading || !newUsername.trim()}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm font-medium w-full md:w-auto"
                        >
                          {settingsLoading ? 'Updating...' : 'Change'}
                        </button>
                      </div>
                      <input 
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all text-sm" 
                        placeholder={user?.name || user?.username || 'Username'}
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs md:text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">Email Address</label>
                      <div className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-100 text-gray-600 text-sm">
                        {user?.email}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Security Tab */}
              {settingsTab === 'security' && (
                <div>
                  <h4 className="text-xl md:text-2xl font-bold mb-6 pr-8">Security Settings</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl text-sm md:text-base ${settingsMessage.includes('✅') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs md:text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Current Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all text-sm" 
                        placeholder="Enter current password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs md:text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">New Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all text-sm" 
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs md:text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Confirm New Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all text-sm" 
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>

                    <button 
                      onClick={handleChangePassword}
                      disabled={settingsLoading}
                      className="w-full py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm md:text-base transition-all"
                    >
                      {settingsLoading ? 'Changing Password...' : 'Change Password'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Delete Account?</h2>
            <p className="text-gray-600 mb-6">Are you sure you want to permanently delete your account? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditorPage;