import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const SettingsPage = () => {
  const navigate = useNavigate();
  const fileInputRef = React.useRef(null);
  const [activeTab, setActiveTab] = useState('profile');
  const [isEmailEditable, setIsEmailEditable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', msg: '' });
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    shareNotifications: true,
    collaborationNotifications: true,
  });

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    avatar: null,
  });
  const [deleteStep, setDeleteStep] = useState(null); // null, 'email', 'password-setup', 'verify'
  const [deleteEmail, setDeleteEmail] = useState('');
  const [deleteOtp, setDeleteOtp] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePasswordConfirm, setDeletePasswordConfirm] = useState('');
  const [userHasPassword, setUserHasPassword] = useState(false);

  useEffect(() => {
    // Apply theme immediately when component mounts or theme state changes
    console.log('🎨 Applying theme:', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      console.log('✅ Dark class added');
    } else {
      document.documentElement.classList.remove('dark');
      console.log('✅ Dark class removed');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/auth');
        return;
      }

      try {
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const res = await axios.get(`${baseUrl}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setFormData(prev => ({
          ...prev,
          username: res.data.username,
          email: res.data.email,
          avatar: res.data.avatar || null,
        }));
        setDeleteEmail(res.data.email);
        setUserHasPassword(res.data.hasPassword !== false); // Assume true unless backend says false

        localStorage.setItem('user', JSON.stringify(res.data));
      } catch (err) {
        console.error("Дата татахад алдаа гарлаа:", err);
        if (err.response?.status === 401) navigate('/auth');
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', msg: '' });

    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      const updateData = {
        username: formData.username,
      };

      if (isEmailEditable) {
        updateData.email = formData.email;
      }

      if (formData.currentPassword && formData.newPassword) {
        updateData.currentPassword = formData.currentPassword;
        updateData.newPassword = formData.newPassword;
      }

      const res = await axios.put(`${baseUrl}/api/users/profile`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      localStorage.setItem('user', JSON.stringify(res.data));
      setStatus({ type: 'success', msg: 'Амжилттай шинэчлэгдлээ!' });
      setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '' }));
      setIsEmailEditable(false);
      window.dispatchEvent(new Event("authChanged"));
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.error || 'Алдаа гарлаа' });
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationUpdate = async (key, value) => {
    const newNotifications = { ...notifications, [key]: value };
    setNotifications(newNotifications);
    
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      await axios.put(`${baseUrl}/api/users/notifications`, newNotifications, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStatus({ type: 'success', msg: 'Мэдэгдлийн тохиргоо шинэчлэгдлээ!' });
    } catch (err) {
      setStatus({ type: 'error', msg: 'Мэдэгдлийн тохиргоо өөрчлөхөд алдаа' });
      // Revert on error
      setNotifications(notifications);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChanged'));
    navigate('/auth');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Reset file input to allow selecting same file twice
    e.target.value = '';

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setStatus({ type: 'error', msg: 'Зураг сонгоно уу' });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setStatus({ type: 'error', msg: 'Зураг хэмжээ 2MB-аас хэтэрсэн байна' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', msg: '' });

    // Convert to base64
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64 = event.target.result;
        const token = localStorage.getItem('token');
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        
        const res = await axios.put(`${baseUrl}/api/users/avatar`, { avatar: base64 }, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        setFormData(prev => ({ ...prev, avatar: res.data.avatar }));
        localStorage.setItem('user', JSON.stringify(res.data));
        setStatus({ type: 'success', msg: 'Аватар амжилттай шинэчлэгдлээ!' });
      } catch (err) {
        console.error('Avatar upload error:', err);
        setStatus({ type: 'error', msg: err.response?.data?.error || 'Аватар шинэчлэхэд алдаа гарлаа' });
      } finally {
        setLoading(false);
      }
    };
    reader.onerror = () => {
      setLoading(false);
      setStatus({ type: 'error', msg: 'Зураг уншихэд алдаа гарлаа' });
    };
    reader.readAsDataURL(file);
  };

  const handleSendDeleteEmail = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      await axios.post(`${baseUrl}/api/users/send-delete-email`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setDeleteStep('verify');
      setStatus({ type: 'success', msg: 'Баталгаажуулах код имэйл хаягруу илгээлээ' });
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.error || 'Имэйл илгээхэд алдаа гарлаа' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndDelete = async () => {
    if (!deleteOtp) {
      setStatus({ type: 'error', msg: 'OTP код шаардлагатай' });
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      const deleteData = {
        otp: deleteOtp,
      };

      // If user doesn't have password (Google auth) and they just set one
      if (!userHasPassword && deletePassword) {
        if (deletePassword !== deletePasswordConfirm) {
          setStatus({ type: 'error', msg: 'Нууц үг таарахгүй байна' });
          setLoading(false);
          return;
        }
        deleteData.newPassword = deletePassword;
      } else if (userHasPassword && deletePassword) {
        // If user has password, verify it
        deleteData.password = deletePassword;
      }

      await axios.post(`${baseUrl}/api/users/verify-delete-account`, deleteData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('authChanged'));
      navigate('/auth');
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.error || 'Аккаунт устгахэд алдаа гарлаа' });
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Профайл', icon: '👤' },
    { id: 'notifications', label: 'Мэдэгдлүүд', icon: '🔔' },
    { id: 'security', label: 'Аюулгүй байдал', icon: '🔒' },
    { id: 'appearance', label: 'Үзэмж', icon: '🎨' },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-gray-900 py-3 sm:py-6 lg:py-12 px-2 sm:px-3 lg:px-6 transition-colors safe-area-inset">
      <div className="max-w-4xl mx-auto w-full">
        {/* Back Button */}
        <button 
          onClick={() => navigate('/dashboard')} 
          className="mb-3 sm:mb-4 lg:mb-8 flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white active:scale-95 transition-all font-medium group text-sm"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          <span className="hidden sm:inline">Буцах</span>
        </button>

        {/* Main Container */}
        <div className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl lg:rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          {/* Tabs - Optimized for mobile */}
          <div className="flex border-b border-gray-100 dark:border-gray-700 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none]">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 sm:px-4 lg:px-6 py-2.5 sm:py-3 lg:py-5 font-bold text-[11px] sm:text-xs lg:text-sm uppercase tracking-wider transition-all border-b-2 whitespace-nowrap snap-always flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[60px] sm:min-w-auto ${
                  activeTab === tab.id
                    ? 'bg-blue-50 dark:bg-blue-900 text-blue-600 dark:text-blue-400 border-blue-600 shadow-inset'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                <span className="text-base sm:text-lg">{tab.icon}</span>
                <span className="hidden xs:inline sm:block">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="p-2.5 sm:p-6 lg:p-10">
            {status.msg && (
              <div className={`mb-3 sm:mb-4 lg:mb-6 p-2.5 sm:p-3 lg:p-4 rounded-lg sm:rounded-lg text-xs sm:text-sm font-medium text-center animate-pulse ${status.type === 'success' ? 'bg-green-50 dark:bg-green-900 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-900 text-red-600 dark:text-red-400'}`}>
                {status.msg}
              </div>
            )}

            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div>
                <div className="flex flex-col items-center mb-6 sm:mb-8 lg:mb-10">
                  <div className="relative">
                    {formData.avatar ? (
                      <img src={formData.avatar} alt="Avatar" className="w-16 sm:w-20 lg:w-24 h-16 sm:h-20 lg:h-24 bg-blue-600 rounded-lg sm:rounded-xl lg:rounded-2xl object-cover shadow-lg text-white text-2xl sm:text-3xl lg:text-4xl font-bold" />
                    ) : (
                      <div className="w-16 sm:w-20 lg:w-24 h-16 sm:h-20 lg:h-24 bg-blue-600 rounded-lg sm:rounded-xl lg:rounded-2xl flex items-center justify-center text-white text-2xl sm:text-3xl lg:text-4xl font-bold shadow-lg">
                        {formData.username?.charAt(0) || '?'}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loading}
                      className="absolute bottom-0 right-0 bg-blue-600 text-white p-1.5 sm:p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-all shadow-lg hover:scale-110 active:scale-95 disabled:opacity-50"
                      title="Зураг сонгох"
                    >
                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mt-3 sm:mt-4">Профайл тохиргоо</h2>
                </div>

                <form onSubmit={handleUpdate} className="space-y-3 sm:space-y-4 lg:space-y-6">
                  <div>
                    <label className="block text-[8px] sm:text-[9px] lg:text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 sm:mb-1.5 ml-0.5">Хэрэглэгчийн нэр</label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({...formData, username: e.target.value})}
                      className="w-full px-2.5 sm:px-3 lg:px-4 py-2 sm:py-2.5 lg:py-3 text-xs sm:text-sm lg:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white border border-transparent rounded-lg focus:bg-white dark:focus:bg-gray-600 focus:border-blue-500 transition-all outline-none font-medium"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1 sm:mb-1.5 px-0.5">
                      <label className="text-[8px] sm:text-[9px] lg:text-xs font-bold text-gray-400 uppercase tracking-widest">Имейл хаяг</label>
                      <button type="button" onClick={() => setIsEmailEditable(!isEmailEditable)} className="text-[8px] sm:text-[9px] lg:text-xs font-bold text-blue-600 dark:text-blue-400 uppercase hover:underline active:scale-95">
                        {isEmailEditable ? "Болих" : "Өөрчлөх"}
                      </button>
                    </div>
                    <input
                      type="email"
                      value={formData.email}
                      disabled={!isEmailEditable}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className={`w-full px-2.5 sm:px-3 lg:px-4 py-2 sm:py-2.5 lg:py-3 text-xs sm:text-sm lg:text-base border border-transparent rounded-lg transition-all outline-none font-medium ${isEmailEditable ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white border-blue-500' : 'bg-gray-100 dark:bg-gray-600 text-gray-400 cursor-not-allowed'}`}
                    />
                  </div>

                  <div className="pt-2.5 sm:pt-3 lg:pt-6 border-t border-gray-100 dark:border-gray-700 space-y-2 sm:space-y-2.5 lg:space-y-3">
                    <p className="text-[8px] sm:text-xs lg:text-sm font-bold text-gray-900 dark:text-white ml-0.5">Нууц үг шинэчлэх</p>
                    <input
                      type="password"
                      placeholder="Одоогийн нууц үг"
                      value={formData.currentPassword}
                      onChange={(e) => setFormData({...formData, currentPassword: e.target.value})}
                      className="w-full px-2.5 sm:px-3 lg:px-4 py-2 sm:py-2.5 lg:py-3 text-xs sm:text-sm lg:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 border border-transparent rounded-lg focus:bg-white dark:focus:bg-gray-600 focus:border-blue-500 transition-all outline-none"
                    />
                    <input
                      type="password"
                      placeholder="Шинэ нууц үг"
                      value={formData.newPassword}
                      onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                      className="w-full px-2.5 sm:px-3 lg:px-4 py-2 sm:py-2.5 lg:py-3 text-xs sm:text-sm lg:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 border border-transparent rounded-lg focus:bg-white dark:focus:bg-gray-600 focus:border-blue-500 transition-all outline-none"
                    />
                  </div>

                  <button type="submit" disabled={loading} className="w-full bg-gray-900 dark:bg-blue-600 text-white text-xs sm:text-sm lg:text-base py-2 sm:py-2.5 lg:py-4 rounded-lg font-bold hover:bg-black dark:hover:bg-blue-700 hover:-translate-y-0.5 transition-all shadow-lg disabled:opacity-50 mt-2 sm:mt-2.5 lg:mt-3 active:scale-95">
                    {loading ? 'Шинэчилж байна...' : 'Өөрчлөлтийг хадгалах'}
                  </button>
                </form>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 lg:mb-8">Мэдэгдлийн тохиргоо</h2>
                
                <div className="space-y-3 sm:space-y-4 lg:space-y-6">
                  {[
                    { key: 'emailNotifications', label: 'Имейлээр мэдэгдэл', desc: 'Системийн үйл ажиллагааны тухай имэйл хүлээн авна' },
                    { key: 'shareNotifications', label: 'Хуваалцах мэдэгдэл', desc: 'Баримтыг бусдаас хуваалцахад мэдэгдэл' },
                    { key: 'collaborationNotifications', label: 'Хамтын ажлын мэдэгдэл', desc: 'Хамтран засвал мэдэгдэх' },
                  ].map(item => (
                    <div key={item.key} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 lg:p-6 bg-gray-50 dark:bg-gray-700 rounded-lg sm:rounded-xl lg:rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors gap-3 sm:gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm sm:text-base text-gray-900 dark:text-white">{item.label}</p>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">{item.desc}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                        <input
                          type="checkbox"
                          checked={notifications[item.key]}
                          onChange={(e) => handleNotificationUpdate(item.key, e.target.checked)}
                          className="sr-only"
                        />
                        <div className={`w-12 h-7 sm:w-14 sm:h-8 rounded-full transition-colors ${notifications[item.key] ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                        <div className={`absolute left-1 w-5 h-5 sm:w-6 sm:h-6 bg-white rounded-full transition-transform ${notifications[item.key] ? 'translate-x-5 sm:translate-x-6' : ''}`}></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 lg:mb-8">Аюулгүй байдлын тохиргоо</h2>
                
                <div className="space-y-3 sm:space-y-4 lg:space-y-6">
                  <div className="p-3 sm:p-4 lg:p-6 bg-gray-50 dark:bg-gray-700 rounded-lg sm:rounded-xl lg:rounded-2xl">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm sm:text-base text-gray-900 dark:text-white">Идэвхтэй сессүүд</p>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-2">Идэвхтэй сессүүдийн жагсаалт</p>
                        <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-500 mt-3 sm:mt-4">✅ Энэ төхөөрөмж (одоогийн)</p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Delete Account Button */}
                  {deleteStep === null && (
                    <button
                      onClick={() => setDeleteStep('email')}
                      disabled={loading}
                      className="w-full bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white text-sm sm:text-base py-2.5 sm:py-3 lg:py-4 rounded-lg sm:rounded-xl lg:rounded-2xl font-bold transition-all shadow-lg hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
                    >
                      🗑️ Аккаунтыг устгах
                    </button>
                  )}

                  <div className="p-3 sm:p-4 lg:p-6 bg-red-50 dark:bg-red-900/20 rounded-lg sm:rounded-xl lg:rounded-2xl border border-red-200 dark:border-red-800">
                    <p className="font-bold text-xs sm:text-sm lg:text-base text-red-600 dark:text-red-400 mb-2 sm:mb-3 lg:mb-4">⚠️ Аккаунтыг устгах</p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-4 sm:mb-5 lg:mb-6">Энэ үйлдлийг буцаах боломжгүй. Бүх өгөгдөл үүрэн устгаагдах болно.</p>
                    
                    {deleteStep === 'email' && (
                      <div className="space-y-3 sm:space-y-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white">Баталгаажуулах код имэйл хаягруу илгээх уу?</p>
                        <p className="text-[10px] sm:text-xs text-gray-600 dark:text-gray-400 break-all">{deleteEmail}</p>
                        <div className="flex gap-2 sm:gap-3 lg:gap-4">
                          <button
                            onClick={() => {
                              setDeleteStep(null);
                              setDeleteOtp('');
                              setDeletePassword('');
                            }}
                            className="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white text-xs sm:text-sm py-2 sm:py-2.5 lg:py-3 rounded-lg font-bold hover:bg-gray-400 dark:hover:bg-gray-500 transition-all"
                          >
                            Болих
                          </button>
                          <button
                            onClick={handleSendDeleteEmail}
                            disabled={loading}
                            className="flex-1 bg-red-600 text-white text-xs sm:text-sm py-2 sm:py-2.5 lg:py-3 rounded-lg font-bold hover:bg-red-700 transition-all disabled:opacity-50"
                          >
                            {loading ? 'Илгээж байна...' : 'Илгээх'}
                          </button>
                        </div>
                      </div>
                    )}

                    {deleteStep === 'verify' && (
                      <div className="space-y-3 sm:space-y-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white">Имэйл хаягруу орсон кодыг оруулна уу</p>
                        <input
                          type="text"
                          placeholder="6 оронтой код"
                          value={deleteOtp}
                          onChange={(e) => setDeleteOtp(e.target.value)}
                          className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 dark:bg-gray-700 text-xs sm:text-sm text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 rounded-lg text-center tracking-widest focus:border-red-500 outline-none"
                          maxLength="6"
                        />
                        
                        {userHasPassword ? (
                          <input
                            type="password"
                            placeholder="Нууц үг (баталгаажуулахын тулд)"
                            value={deletePassword}
                            onChange={(e) => setDeletePassword(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 rounded-lg focus:border-red-500 outline-none"
                          />
                        ) : (
                          <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 lg:p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="text-[9px] sm:text-xs lg:text-sm font-semibold text-blue-700 dark:text-blue-300">👤 Google аккаунтаа ашигладаг байгаа тул нууц үг байхгүй байна</p>
                            <p className="text-[9px] sm:text-xs text-blue-600 dark:text-blue-400">Аккаунт устгахын өмнө нууц үг тогтоож өгөх шаардлагатай</p>
                            <input
                              type="password"
                              placeholder="Шинэ нууц үг тогтоох"
                              value={deletePassword}
                              onChange={(e) => setDeletePassword(e.target.value)}
                              className="w-full px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-blue-300 dark:border-blue-600 rounded outline-none focus:border-blue-500"
                            />
                            <input
                              type="password"
                              placeholder="Нууц үг баталгаажуулах"
                              value={deletePasswordConfirm}
                              onChange={(e) => setDeletePasswordConfirm(e.target.value)}
                              className="w-full px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-blue-300 dark:border-blue-600 rounded outline-none focus:border-blue-500"
                            />
                          </div>
                        )}

                        <div className="flex gap-2 sm:gap-3 lg:gap-4">
                          <button
                            onClick={() => {
                              setDeleteStep('email');
                              setDeleteOtp('');
                              setDeletePassword('');
                              setDeletePasswordConfirm('');
                            }}
                            className="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white text-xs sm:text-sm py-2 sm:py-2.5 lg:py-3 rounded-lg font-bold hover:bg-gray-400 dark:hover:bg-gray-500 transition-all"
                          >
                            Буцаах
                          </button>
                          <button
                            onClick={handleVerifyAndDelete}
                            disabled={loading || !deleteOtp || (!userHasPassword && (!deletePassword || deletePassword !== deletePasswordConfirm))}
                            className="flex-1 bg-red-600 text-white text-xs sm:text-sm py-2 sm:py-2.5 lg:py-3 rounded-lg font-bold hover:bg-red-700 transition-all disabled:opacity-50"
                          >
                            {loading ? 'Устгаж байна...' : 'Устгалтыг баталгаажуулах'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Appearance Tab */}
            {activeTab === 'appearance' && (
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 lg:mb-8">Үзэмжийн тохиргоо</h2>
                
                <div className="space-y-4 sm:space-y-5 lg:space-y-6">
                  <div>
                    <p className="font-bold text-sm sm:text-base text-gray-900 dark:text-white mb-3 sm:mb-4">Сэдэв</p>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:gap-4">
                      {[
                        { id: 'light', label: '☀️ Цагаан сэдэв', icon: '☀️' },
                        { id: 'dark', label: '🌙 Хар сэдэв', icon: '🌙' },
                      ].map(option => (
                        <button
                          key={option.id}
                          onClick={() => setTheme(option.id)}
                          className={`p-3 sm:p-4 lg:p-6 rounded-lg sm:rounded-xl lg:rounded-2xl border-2 transition-all font-bold text-xs sm:text-sm lg:text-base ${
                            theme === option.id
                              ? 'bg-blue-50 dark:bg-blue-900 border-blue-600 text-blue-900 dark:text-white'
                              : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-900 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-500'
                          }`}
                        >
                          <span className="text-lg sm:text-xl lg:text-2xl block mb-1 sm:mb-2">{option.icon}</span>
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 sm:p-4 lg:p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg sm:rounded-xl lg:rounded-2xl border border-blue-200 dark:border-blue-800">
                    <p className="text-xs sm:text-sm text-blue-600 dark:text-blue-400">✅ Сэдэв шаашгүй өөрчлөгдлөө</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Logout Button */}
          <div className="border-t border-gray-100 dark:border-gray-700 p-2.5 sm:p-4 lg:p-8">
            <button
              onClick={handleLogout}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs sm:text-sm lg:text-base py-2.5 sm:py-3 lg:py-4 rounded-lg sm:rounded-lg lg:rounded-xl font-bold hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              👋 Гарах
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;