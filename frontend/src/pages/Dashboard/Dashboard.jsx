import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import { 
  FolderPlus, FileText, MoreVertical, Folder, 
  Search, Plus, ArrowLeft, Trash2, Edit3, Link, Type, Trash, 
  Menu, ChevronDown, LayoutGrid, List, Settings, LogOut, X,
  Clock, Star, Archive, HelpCircle, RotateCcw, Info,
  UserPlus, ExternalLink, Download, Copy, History, Check,
  Share2, Printer, User, Shield, Bell, Palette
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5000/api';

const Dashboard = () => {
  const [documents, setDocuments] = useState([]);
  const [folders, setFolders] = useState([]);
  const [activeFolder, setActiveFolder] = useState(null);
  const [view, setView] = useState('all'); 
  const [layout, setLayout] = useState('grid'); 
  const [sortBy, setSortBy] = useState('updatedAt');
  
  const [loading, setLoading] = useState(true);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  
  // Profile settings
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emailVerificationCode, setEmailVerificationCode] = useState('');
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  
  // Security settings
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Appearance settings
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  
  // Notification settings
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [newFolderName, setNewFolderName] = useState('');
  
  const [renamingDocId, setRenamingDocId] = useState(null);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [copiedLinkId, setCopiedLinkId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [menuId, setMenuId] = useState(null); 
  const [folderMenuId, setFolderMenuId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && savedUser !== 'undefined') {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  
  const navigate = useNavigate();

  const fetchUserData = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      navigate('/auth');
      return;
    }
    
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      if (response.data.success) {
        setUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error("Failed to fetch user data");
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.clear();
        sessionStorage.clear();
        navigate('/auth');
      }
    }
  }, [navigate]);

  const getInitial = () => {
    if (user && user.username) return user.username.charAt(0).toUpperCase();
    if (user && user.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const currentToken = localStorage.getItem('token');
      const authHeader = { Authorization: `Bearer ${currentToken}` };

      const [docsRes, foldersRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/documents`, { headers: authHeader }),
        axios.get(`${API_BASE_URL}/folders`, { headers: authHeader })
      ]);
      
      setDocuments(docsRes.data.documents || []);
      setFolders(foldersRes.data.folders || []);
    } catch (error) {
      console.error("Fetch error:", error);
      if (error.response?.status === 403 || error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.clear();
    sessionStorage.clear();
    
    setUser(null);
    
    window.location.href = '/auth';
    
  }, []);

  useEffect(() => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      navigate('/auth');
      return;
    }
    
    fetchUserData();
    fetchData();
    
    const closeAll = () => {
      setMenuId(null);
      setFolderMenuId(null);
      setShowUserDropdown(false);
    };
    window.addEventListener('click', closeAll);
    return () => window.removeEventListener('click', closeAll);
  }, [fetchUserData, fetchData, navigate]);

  const handleUpdateUsername = async () => {
    if (!newUsername.trim()) return;
    setSettingsLoading(true);
    setSettingsMessage('');
    
    try {
      const currentToken = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/auth/update-profile`, 
        { username: newUsername }, 
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      
      if (response.data.success) {
        setUser(prev => ({ ...prev, username: newUsername }));
        localStorage.setItem('user', JSON.stringify({ ...user, username: newUsername }));
        setNewUsername('');
        setSettingsMessage('Username updated successfully!');
        setTimeout(() => setSettingsMessage(''), 3000);
      }
    } catch (error) {
      setSettingsMessage(error.response?.data?.error || 'Failed to update username');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleSendEmailVerification = async () => {
    if (!newEmail.trim()) return;
    setSettingsLoading(true);
    setSettingsMessage('');
    
    try {
      const currentToken = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/auth/send-email-verification`, 
        { newEmail }, 
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      
      if (response.data.success) {
        setShowEmailVerification(true);
        setSettingsMessage('Verification code sent to your new email!');
        setTimeout(() => setSettingsMessage(''), 3000);
      }
    } catch (error) {
      setSettingsMessage(error.response?.data?.error || 'Failed to send verification code');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!emailVerificationCode.trim()) return;
    setSettingsLoading(true);
    setSettingsMessage('');
    
    try {
      const currentToken = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/auth/verify-email-change`, 
        { newEmail, verificationCode: emailVerificationCode }, 
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      
      if (response.data.success) {
        setUser(prev => ({ ...prev, email: newEmail }));
        localStorage.setItem('user', JSON.stringify({ ...user, email: newEmail }));
        setNewEmail('');
        setEmailVerificationCode('');
        setShowEmailVerification(false);
        setSettingsMessage('Email updated successfully!');
        setTimeout(() => setSettingsMessage(''), 3000);
      }
    } catch (error) {
      setSettingsMessage(error.response?.data?.error || 'Invalid verification code');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      setSettingsMessage('Please fill all password fields');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setSettingsMessage('New passwords do not match');
      return;
    }
    
    if (newPassword.length < 6) {
      setSettingsMessage('New password must be at least 6 characters');
      return;
    }
    
    setSettingsLoading(true);
    setSettingsMessage('');
    
    try {
      const currentToken = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/auth/change-password`, 
        { oldPassword, newPassword }, 
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      
      if (response.data.success) {
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setSettingsMessage('Password changed successfully!');
        setTimeout(() => setSettingsMessage(''), 3000);
      }
    } catch (error) {
      setSettingsMessage(error.response?.data?.error || 'Failed to change password');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.className = newTheme === 'dark' ? 'dark' : '';
  };

  const handleUpdateNotifications = async () => {
    setSettingsLoading(true);
    setSettingsMessage('');
    
    try {
      const currentToken = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/auth/update-notifications`, 
        { emailNotifications, pushNotifications }, 
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      
      if (response.data.success) {
        setSettingsMessage('Notification preferences updated!');
        setTimeout(() => setSettingsMessage(''), 3000);
      }
    } catch (error) {
      setSettingsMessage(error.response?.data?.error || 'Failed to update notifications');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleDeleteAllDocuments = async () => {
    if (!window.confirm('Are you sure you want to delete all documents? This cannot be undone.')) return;
    const currentToken = localStorage.getItem('token');
    try {
      await axios.delete(`${API_BASE_URL}/documents/all`, { headers: { Authorization: `Bearer ${currentToken}` } });
      setDocuments([]);
      setActiveFolder(null);
      setView('all');
      alert('All documents deleted successfully');
    } catch (error) {
      console.error('Delete all error:', error);
      alert('Failed to delete all documents');
    }
  };

  const handleCreateDocument = async (folderId = null) => {
    if (isCreating) return;
    setIsCreating(true);
    const currentToken = localStorage.getItem('token');
    try {
      const res = await axios.post(`${API_BASE_URL}/documents`, 
        { 
          title: "Untitled Document", 
          folderId: folderId || (activeFolder ? activeFolder.id : null),
          isTrash: false, isStarred: false, isArchived: false
        },
        { headers: { Authorization: `Bearer ${currentToken}` } }
      );
      if (res.data.success) navigate(`/editor/${res.data.document.id}`);
    } catch (error) {
      alert("Алдаа гарлаа");
    } finally {
      setIsCreating(false);
    }
  };

  const updateDocStatus = async (e, id, updates) => {
    e.stopPropagation();
    setMenuId(null);
    const currentToken = localStorage.getItem('token');
    try {
      await axios.put(`${API_BASE_URL}/documents/${id}`, updates, { 
        headers: { Authorization: `Bearer ${currentToken}` } 
      });
      setDocuments(prev => prev.map(doc => doc.id === id ? { ...doc, ...updates } : doc));
    } catch (error) {
      alert("Алдаа гарлаа");
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameValue.trim()) return;
    const currentToken = localStorage.getItem('token');
    const config = { headers: { Authorization: `Bearer ${currentToken}` } };

    try {
      if (renamingDocId) {
        await axios.put(`${API_BASE_URL}/documents/${renamingDocId}`, { title: renameValue }, config);

        setDocuments(prev => prev.map(doc => doc.id === renamingDocId ? { ...doc, title: renameValue } : doc));
        setRenamingDocId(null);
      } else if (renamingFolderId) {
        await axios.put(`${API_BASE_URL}/folders/${renamingFolderId}`, { name: renameValue }, config);

        setFolders(prev => prev.map(f => f.id === renamingFolderId ? { ...f, name: renameValue } : f));
        if (activeFolder?.id === renamingFolderId) {
          setActiveFolder(prev => ({ ...prev, name: renameValue }));
        }
        setRenamingFolderId(null);
      }

      setRenameValue('');

    } catch (error) {
      console.error("Rename error:", error);
      alert(error.response?.data?.error || "Алдаа гарлаа");
    }
  };

  const handlePermanentDelete = async (e, id) => {
    e.stopPropagation();
    if (window.confirm("Permanently delete? This action cannot be undone.")) {
      const currentToken = localStorage.getItem('token');
      try {
        await axios.delete(`${API_BASE_URL}/documents/${id}`, { 
          headers: { Authorization: `Bearer ${currentToken}` } 
        });
        setDocuments(prev => prev.filter(doc => doc.id !== id));
      } catch (error) {
        alert("Алдаа гарлаа");
      }
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const currentToken = localStorage.getItem('token');
    try {
      const res = await axios.post(`${API_BASE_URL}/folders`, { name: newFolderName }, { 
        headers: { Authorization: `Bearer ${currentToken}` } 
      });
      setFolders(prev => [...prev, res.data.folder]);
      setNewFolderName('');
      setShowFolderModal(false);
    } catch (error) {
      alert("Алдаа гарлаа");
    }
  };

  const handleCopyLink = async (e, docId) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLinkId(docId);
      setTimeout(() => setCopiedLinkId(null), 2000);
      setMenuId(null);
    } catch (error) {
      alert("Линкийг копи хийхэд алдаа гарлаа");
    }
  };

  const filteredDocs = useMemo(() => {
    let filtered = documents.filter(doc => 
      (doc.title || "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (view === 'trash') {
      filtered = filtered.filter(doc => doc.isTrash);
    } else {
      filtered = filtered.filter(doc => !doc.isTrash);
      if (view === 'starred') filtered = filtered.filter(doc => doc.isStarred);
      else if (view === 'archive') filtered = filtered.filter(doc => doc.isArchived);
      if (activeFolder && view === 'all') {
        filtered = filtered.filter(doc => doc.folderId === activeFolder.id);
      }
    }

    return filtered.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
  }, [documents, searchQuery, view, activeFolder, sortBy]);

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-white">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-white font-sans overflow-hidden">
      
      <header className="bg-white h-[64px] flex items-center px-2 sm:px-4 shrink-0 z-50 border-b gap-2">
        <div className="flex items-center gap-1 min-w-0 flex-shrink-0">
          <button onClick={() => setIsSidebarOpen(true)} className="p-3 hover:bg-gray-100 rounded-full text-gray-600">
            <Menu size={22} />
          </button>
          <div className="hidden sm:flex items-center gap-2 cursor-pointer ml-1" onClick={() => {setView('all'); setActiveFolder(null);}}>
            <div className="bg-blue-600 p-1.5 rounded-lg text-white shadow-sm"><FileText size={20} /></div>
            <span className="text-[22px] text-gray-600 font-normal ml-1">Docs</span>
          </div>
        </div>
        
        <div className="flex-1 max-w-[720px] mx-auto px-2 sm:px-4 hidden sm:block">
          <div className="relative group">
            <Search className="absolute left-4 top-3 text-gray-400 group-focus-within:text-blue-500" size={20} />
            <input 
              type="text" placeholder="Search documents"
              className="w-full h-[48px] pl-12 pr-6 bg-[#F1F3F4] focus:bg-white border border-transparent focus:shadow-md rounded-lg outline-none transition-all"
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 hover:bg-gray-100 rounded-full text-gray-600 transition-colors hidden sm:block">
            <Settings size={22} />
          </button>
          
          <div className="relative">
            <div 
              onClick={(e) => { e.stopPropagation(); setShowUserDropdown(!showUserDropdown); }}
              className="w-9 h-9 rounded-full bg-indigo-700 text-white flex items-center justify-center font-medium cursor-pointer ring-2 ring-transparent hover:ring-gray-200 ml-2"
            >
              {getInitial()}
            </div>
            
            {showUserDropdown && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white border rounded-xl shadow-2xl py-3 z-[100]" onClick={e => e.stopPropagation()}>
                <div className="px-6 py-3 border-b mb-2">
                  <p className="text-sm font-bold text-gray-800">{user?.username}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
                <button onClick={() => {setShowSettingsModal(true); setShowUserDropdown(false);}} className="w-full text-left px-6 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3">
                  <User size={16} /> Profile Settings
                </button>
                <button onClick={handleLogout} className="w-full text-left px-6 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium mt-2">
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        
        <div className={`fixed inset-0 bg-black/40 z-[60] transition-opacity ${isSidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`} onClick={() => setIsSidebarOpen(false)} />
        <aside className={`fixed inset-y-0 left-0 w-[280px] bg-white z-[70] shadow-2xl transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="h-[64px] flex items-center px-4 border-b">
            <button onClick={() => setIsSidebarOpen(false)} className="p-3 hover:bg-gray-100 rounded-full text-gray-600"><Menu size={22} /></button>
            <span className="text-xl text-gray-700 ml-4 font-medium">Docs</span>
          </div>
          
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto py-3">
              <nav className="pr-2 space-y-0.5">
                <div onClick={() => { setView('all'); setActiveFolder(null); setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-6 py-3 rounded-r-full cursor-pointer ${view === 'all' && !activeFolder ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}>
                  <FileText size={20} /> <span className="text-sm">Documents</span>
                </div>
                <div onClick={() => { setView('starred'); setActiveFolder(null); setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-6 py-3 rounded-r-full cursor-pointer ${view === 'starred' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}>
                  <Star size={20} /> <span className="text-sm">Starred</span>
                </div>
                
                <div className="border-t my-4 ml-6 mr-2"></div>
                <div className="px-6 py-2 flex items-center justify-between group">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Folders</span>
                  <button onClick={() => setShowFolderModal(true)} className="p-1 hover:bg-blue-50 rounded text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"><Plus size={18} /></button>
                </div>
                
                <div className="max-h-[250px] overflow-y-auto">
                  {folders.map(folder => (
                    <div key={folder.id} onClick={() => { setActiveFolder(folder); setView('all'); setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-6 py-2.5 rounded-r-full cursor-pointer transition-colors group relative ${activeFolder?.id === folder.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}>
                      <Folder size={18} className={activeFolder?.id === folder.id ? 'text-blue-500' : 'text-gray-400'} />
                      <span className="text-sm truncate flex-1">{folder.name}</span>
                      
                      <button 
                        onClick={(e) => { e.stopPropagation(); setFolderMenuId(folderMenuId === folder.id ? null : folder.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded transition-all"
                      >
                        <MoreVertical size={14} />
                      </button>

                      {folderMenuId === folder.id && (
                        <div className="absolute left-full top-0 ml-2 w-40 bg-white border shadow-xl rounded-lg py-1 z-[80]" onClick={e => e.stopPropagation()}>
                           <button onClick={() => {setRenamingFolderId(folder.id); setRenameValue(folder.name); setFolderMenuId(null);}} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"><Edit3 size={14}/> Rename</button>
                           <button className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"><Trash2 size={14}/> Delete</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="border-t my-4 ml-6 mr-2"></div>
                <div onClick={() => { setView('archive'); setActiveFolder(null); setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-6 py-3 rounded-r-full cursor-pointer ${view === 'archive' ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}>
                  <Archive size={20} /> <span className="text-sm">Archive</span>
                </div>
                <div onClick={() => { setView('trash'); setActiveFolder(null); setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-6 py-3 rounded-r-full cursor-pointer ${view === 'trash' ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}>
                  <Trash2 size={20} /> <span className="text-sm">Trash</span>
                </div>
              </nav>
            </div>
            
            <div className="p-4 border-t bg-gray-50 mb-[64px]">
              <button onClick={() => {setShowSettingsModal(true); setIsSidebarOpen(false);}} className="w-full flex items-center gap-4 px-4 py-3 text-gray-700 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-gray-200">
                <Settings size={20} className="text-gray-500" />
                <span className="text-sm font-medium">Settings</span>
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          {view === 'all' && (
            <div className="bg-[#F1F3F4] border-b pb-12 pt-4 px-6">
              <div className="max-w-[1000px] mx-auto">
                <span className="text-base text-gray-700 block mb-4 font-medium">{activeFolder ? `Add to ${activeFolder.name}` : "Start a new document"}</span>
                <div onClick={() => handleCreateDocument()} className="w-36 aspect-[1/1.3] bg-white border border-gray-200 rounded hover:border-blue-500 transition-all cursor-pointer shadow-sm flex items-center justify-center group relative overflow-hidden">
                  <Plus size={48} className="text-red-500 group-hover:scale-110 transition-transform" />
                  {isCreating && <div className="absolute inset-0 bg-white/60 flex items-center justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>}
                </div>
                <span className="text-sm font-medium text-gray-800 mt-2 block ml-1">Blank Document</span>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8 max-w-[1000px] mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
              <div className="flex items-center gap-4">
                {activeFolder && <button onClick={() => setActiveFolder(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><ArrowLeft size={20} /></button>}
                <h2 className="text-lg font-medium text-gray-800">
                  {view === 'trash' ? "Trash" : (view === 'starred' ? "Starred" : (activeFolder ? activeFolder.name : "Recent documents"))}
                </h2>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
                <button onClick={handleDeleteAllDocuments} className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors font-semibold text-sm">Delete All</button>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button onClick={() => setLayout('grid')} className={`p-1.5 rounded ${layout === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}><LayoutGrid size={18} /></button>
                  <button onClick={() => setLayout('list')} className={`p-1.5 rounded ${layout === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}><List size={18} /></button>
                </div>
                <select className="bg-transparent text-sm font-medium text-gray-600 outline-none cursor-pointer border border-gray-300 rounded px-2 py-1" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="updatedAt">Last modified</option>
                  <option value="title">Title (A-Z)</option>
                </select>
              </div>
            </div>

            {layout === 'grid' ? (
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                {filteredDocs.map(doc => (
                  <div key={doc.id} onClick={() => !doc.isTrash && navigate(`/editor/${doc.id}`)} className="flex flex-col group cursor-pointer relative animate-in fade-in duration-300">
                    <div className="aspect-[1/1.3] bg-white border border-gray-200 rounded-lg mb-3 group-hover:border-blue-400 transition-all overflow-hidden shadow-sm relative">
                      <div className="absolute inset-0 flex items-center justify-center bg-[#F8F9FA] group-hover:bg-blue-50/30">
                        <FileText size={48} className="text-gray-200 group-hover:text-blue-100 transition-colors" />
                      </div>
                      {doc.isStarred && !doc.isTrash && <div className="absolute top-2 right-2 text-yellow-400"><Star size={16} fill="currentColor" /></div>}
                    </div>
                    
                    <div className="flex items-start justify-between px-1">
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-sm font-medium text-gray-800 truncate leading-tight">{doc.title}</span>
                        <span className="text-[11px] text-gray-500 mt-1">{new Date(doc.updatedAt).toLocaleDateString()}</span>
                      </div>
                      
                      <div className="relative">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setMenuId(menuId === doc.id ? null : doc.id); }}
                          className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <MoreVertical size={16} />
                        </button>
                        
                        {menuId === doc.id && (
                          <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-2xl z-[100] py-2 animate-in zoom-in-95 duration-100" onClick={e => e.stopPropagation()}>
                            {view === 'trash' ? (
                              <>
                                <button onClick={(e) => updateDocStatus(e, doc.id, { isTrash: false })} className="w-full text-left px-4 py-2.5 text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-3 font-medium">
                                  <RotateCcw size={16} /> Restore
                                </button>
                                <button onClick={(e) => handlePermanentDelete(e, doc.id)} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium">
                                  <Trash2 size={16} /> Delete Forever
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={(e) => updateDocStatus(e, doc.id, { isStarred: !doc.isStarred })} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3">
                                  <Star size={16} className={doc.isStarred ? "text-yellow-500 fill-yellow-500" : ""} /> {doc.isStarred ? "Unstar" : "Star"}
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); setRenamingDocId(doc.id); setRenameValue(doc.title); setMenuId(null); }} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3">
                                  <Type size={16} /> Rename
                                </button>
                                <button onClick={(e) => handleCopyLink(e, doc.id)} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3">
                                  <Copy size={16} /> {copiedLinkId === doc.id ? "Copied!" : "Copy Link"}
                                </button>
                                <button onClick={(e) => updateDocStatus(e, doc.id, { isArchived: !doc.isArchived })} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3">
                                  <Archive size={16} /> {doc.isArchived ? "Unarchive" : "Archive"}
                                </button>
                                <div className="border-t my-1.5"></div>
                                <button onClick={(e) => updateDocStatus(e, doc.id, { isTrash: true })} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium">
                                  <Trash2 size={16} /> Move to Trash
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden bg-white">
                <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b text-xs font-bold text-gray-400 uppercase tracking-widest">
                  <div className="col-span-8">File Name</div>
                  <div className="col-span-3">Modified</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                {filteredDocs.map(doc => (
                  <div key={doc.id} onClick={() => !doc.isTrash && navigate(`/editor/${doc.id}`)} className="grid grid-cols-12 gap-4 px-6 py-4 hover:bg-blue-50/30 border-b last:border-0 cursor-pointer items-center transition-colors group">
                    <div className="col-span-8 flex items-center gap-3 min-w-0">
                      <FileText size={20} className="text-blue-600 shrink-0" />
                      <span className="text-sm font-medium text-gray-800 truncate">{doc.title}</span>
                      {doc.isStarred && <Star size={14} className="text-yellow-400 fill-yellow-400" />}
                    </div>
                    <div className="col-span-3 text-sm text-gray-500">{new Date(doc.updatedAt).toLocaleDateString()}</div>
                    <div className="col-span-1 flex justify-end relative">
                      <button onClick={(e) => { e.stopPropagation(); setMenuId(menuId === doc.id ? null : doc.id); }} className="p-2 hover:bg-gray-100 rounded-full text-gray-400"><MoreVertical size={16} /></button>
                      {menuId === doc.id && (
                        <div className="absolute right-0 top-full mt-2 w-52 bg-white border rounded-xl shadow-2xl z-[100] py-2" onClick={e => e.stopPropagation()}>
                           <button onClick={(e) => updateDocStatus(e, doc.id, { isStarred: !doc.isStarred })} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3">
                              <Star size={16} className={doc.isStarred ? "text-yellow-500 fill-yellow-500" : ""} /> {doc.isStarred ? "Unstar" : "Star"}
                            </button>
                           <button onClick={() => {setRenamingDocId(doc.id); setRenameValue(doc.title); setMenuId(null);}} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3"><Edit3 size={16}/> Rename</button>
                           <button onClick={(e) => handleCopyLink(e, doc.id)} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3"><Copy size={16} /> {copiedLinkId === doc.id ? "Copied!" : "Copy Link"}</button>
                           <button onClick={(e) => updateDocStatus(e, doc.id, { isArchived: !doc.isArchived })} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3"><Archive size={16} /> {doc.isArchived ? "Unarchive" : "Archive"}</button>
                           <div className="border-t my-1.5"></div>
                           <button onClick={(e) => updateDocStatus(e, doc.id, { isTrash: true })} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 font-medium"><Trash2 size={16} /> Move to Trash</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {(renamingDocId || renamingFolderId) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4" onClick={() => {setRenamingDocId(null); setRenamingFolderId(null);}}>
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Edit3 size={24} /></div>
              <h3 className="text-xl font-bold text-gray-800">Rename</h3>
            </div>
            <form onSubmit={handleRenameSubmit}>
              <input autoFocus className="w-full border-2 border-gray-100 rounded-xl px-4 py-3.5 mb-6 outline-none focus:border-blue-500 transition-all font-medium" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} required />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => {setRenamingDocId(null); setRenamingFolderId(null);}} className="px-6 py-2.5 text-gray-500 font-semibold hover:bg-gray-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-8 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 shadow-lg active:scale-95">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFolderModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowFolderModal(false)}>
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><FolderPlus size={24} /></div>
              <h3 className="text-xl font-bold text-gray-800">New folder</h3>
            </div>
            <form onSubmit={handleCreateFolder}>
              <input autoFocus className="w-full border-2 border-gray-100 rounded-xl px-4 py-3.5 mb-6 outline-none focus:border-blue-500 transition-all font-medium" placeholder="Enter folder name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} required />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowFolderModal(false)} className="px-6 py-2.5 text-gray-500 font-semibold hover:bg-gray-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-8 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 shadow-lg active:scale-95">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowSettingsModal(false)}>
          <div className="bg-white rounded-3xl w-full max-w-4xl h-[700px] shadow-2xl flex overflow-hidden animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>

             <aside className="w-64 bg-gray-50 border-r p-6 flex flex-col gap-2">
              <h3 className="text-xl font-bold text-gray-800 mb-6 px-2">Settings</h3>
              <button 
                onClick={() => setSettingsTab('profile')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors ${
                  settingsTab === 'profile' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <User size={18} /> Profile
              </button>
              <button 
                onClick={() => setSettingsTab('notifications')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors ${
                  settingsTab === 'notifications' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Bell size={18} /> Notifications
              </button>
              <button 
                onClick={() => setSettingsTab('security')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors ${
                  settingsTab === 'security' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Shield size={18} /> Security
              </button>
              <button 
                onClick={() => setSettingsTab('appearance')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-colors ${
                  settingsTab === 'appearance' ? 'bg-white shadow-sm border border-gray-200 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Palette size={18} /> Appearance
              </button>
              <div className="mt-auto">
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-xl font-medium"><LogOut size={18} /> Logout</button>
              </div>
            </aside>

            <div className="flex-1 p-10 relative overflow-y-auto">
              <button onClick={() => setShowSettingsModal(false)} className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>

              {/* Profile Tab */}
              {settingsTab === 'profile' && (
                <>
                  <h4 className="text-2xl font-bold mb-8">Profile Details</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl ${settingsMessage.includes('success') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div className="flex items-center gap-6 pb-6 border-b">
                       <div className="w-20 h-20 bg-indigo-700 rounded-2xl flex items-center justify-center text-3xl text-white font-bold">{getInitial()}</div>
                       <div>
                         <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Your Avatar</p>
                         <button className="text-blue-600 font-semibold hover:underline">Change Photo</button>
                       </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest">Username</label>
                        <button 
                          onClick={handleUpdateUsername}
                          disabled={settingsLoading || !newUsername.trim()}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                        >
                          {settingsLoading ? 'Updating...' : 'Change'}
                        </button>
                      </div>
                      <div className="flex gap-3">
                        <input 
                          className="flex-1 border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                          placeholder={user?.username || ''}
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest">Email Address</label>
                        {!showEmailVerification && (
                          <button 
                            onClick={handleSendEmailVerification}
                            disabled={settingsLoading || !newEmail.trim()}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                          >
                            {settingsLoading ? 'Sending...' : 'Change'}
                          </button>
                        )}
                      </div>
                      {!showEmailVerification ? (
                        <div className="flex gap-3">
                          <input 
                            type="email"
                            className="flex-1 border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                            placeholder={user?.email || ''}
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                          />
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-sm text-gray-600">Verification code sent to: <strong>{newEmail}</strong></p>
                          <div className="flex gap-3">
                            <input 
                              className="flex-1 border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                              placeholder="Enter verification code"
                              value={emailVerificationCode}
                              onChange={(e) => setEmailVerificationCode(e.target.value)}
                            />
                            <button 
                              onClick={handleVerifyEmail}
                              disabled={settingsLoading || !emailVerificationCode.trim()}
                              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                            >
                              {settingsLoading ? 'Verifying...' : 'Verify'}
                            </button>
                          </div>
                          <button 
                            onClick={() => {setShowEmailVerification(false); setEmailVerificationCode('');}}
                            className="text-sm text-gray-500 hover:text-gray-700"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Notifications Tab */}
              {settingsTab === 'notifications' && (
                <>
                  <h4 className="text-2xl font-bold mb-8">Notification Preferences</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl ${settingsMessage.includes('success') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 border border-gray-200 rounded-xl">
                      <div>
                        <h5 className="font-semibold text-gray-800">Email Notifications</h5>
                        <p className="text-sm text-gray-600">Receive notifications via email</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={emailNotifications}
                          onChange={(e) => setEmailNotifications(e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 border border-gray-200 rounded-xl">
                      <div>
                        <h5 className="font-semibold text-gray-800">Push Notifications</h5>
                        <p className="text-sm text-gray-600">Receive push notifications in browser</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={pushNotifications}
                          onChange={(e) => setPushNotifications(e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>

                    <button 
                      onClick={handleUpdateNotifications}
                      disabled={settingsLoading}
                      className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {settingsLoading ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </>
              )}

              {/* Security Tab */}
              {settingsTab === 'security' && (
                <>
                  <h4 className="text-2xl font-bold mb-8">Security Settings</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl ${settingsMessage.includes('success') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Current Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                        placeholder="Enter current password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">New Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Confirm New Password</label>
                      <input 
                        type="password"
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all" 
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>

                    <button 
                      onClick={handleChangePassword}
                      disabled={settingsLoading}
                      className="w-full py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {settingsLoading ? 'Changing Password...' : 'Change Password'}
                    </button>
                  </div>
                </>
              )}

              {/* Appearance Tab */}
              {settingsTab === 'appearance' && (
                <>
                  <h4 className="text-2xl font-bold mb-8">Appearance Settings</h4>
                  {settingsMessage && (
                    <div className={`mb-6 p-4 rounded-xl ${settingsMessage.includes('success') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {settingsMessage}
                    </div>
                  )}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Theme</label>
                      <div className="grid grid-cols-2 gap-4">
                        <button 
                          onClick={() => handleThemeChange('light')}
                          className={`p-4 border-2 rounded-xl transition-all ${
                            theme === 'light' 
                              ? 'border-blue-500 bg-blue-50 text-blue-700' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="text-center">
                            <div className="w-8 h-8 bg-yellow-400 rounded-full mx-auto mb-2"></div>
                            <p className="font-medium">Light</p>
                          </div>
                        </button>
                        <button 
                          onClick={() => handleThemeChange('dark')}
                          className={`p-4 border-2 rounded-xl transition-all ${
                            theme === 'dark' 
                              ? 'border-blue-500 bg-blue-50 text-blue-700' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="text-center">
                            <div className="w-8 h-8 bg-gray-800 rounded-full mx-auto mb-2"></div>
                            <p className="font-medium">Dark</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
