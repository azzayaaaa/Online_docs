import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const AuthPage = () => {
  const [isRightPanelActive, setIsRightPanelActive] = useState(false);
  const [authError, setAuthError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const error = params.get('error');
    const needsPasswordSetup = params.get('needsPasswordSetup');

    const handleGoogleLogin = async (authToken, shouldSetupPassword) => {
      try {
        localStorage.setItem('token', authToken);
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const userData = await response.json();
          const userObject = userData.user || userData;
          console.log('✅ Google login successful');
          localStorage.setItem('user', JSON.stringify(userObject));
          window.dispatchEvent(new Event('authChanged'));
          window.history.replaceState({}, '', shouldSetupPassword ? '/setup-password' : '/dashboard');
          navigate(shouldSetupPassword ? '/setup-password' : '/dashboard', { replace: true });
        } else {
          throw new Error('Failed to fetch user');
        }
      } catch (err) {
        console.error('Auth Error:', err);
        localStorage.removeItem('token');
        setAuthError('Login failed. Please try again.');
      }
    };

    if (token) {
      handleGoogleLogin(token, needsPasswordSetup === 'true');
      return;
    }

    if (error) {
      setAuthError(decodeURIComponent(error));
      // Clear the error from URL
      window.history.replaceState({}, '', '/auth');
    }
  }, [location.search, navigate]);

  return (
    <div className="flex items-center justify-center h-screen bg-gray-200 font-sans p-4">
      {/* Error Banner */}
      {authError && (
        <div className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-lg flex items-start gap-3 z-50 animate-in fade-in slide-in-from-top">
          <AlertCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-red-800">Authentication Error</p>
            <p className="text-red-700 text-sm">{authError}</p>
          </div>
          <button onClick={() => setAuthError('')} className="text-red-500 hover:text-red-700 flex-shrink-0">
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-[30px] shadow-2xl relative overflow-hidden w-full max-w-[850px] min-h-[550px]">
        <div className={`absolute top-0 h-full w-1/2 transition-all duration-700 ease-in-out left-0 z-[5] 
          ${isRightPanelActive ? 'translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100 pointer-events-auto'}`}>
          <LoginForm />
        </div>

        <div className={`absolute top-0 h-full w-1/2 transition-all duration-700 ease-in-out left-0 z-[1] 
          ${isRightPanelActive ? 'translate-x-full opacity-100 z-[10] pointer-events-auto' : 'translate-x-0 opacity-0 pointer-events-none'}`}>
          <RegisterForm />
        </div>

        <div className={`absolute top-0 left-1/2 w-1/2 h-full overflow-hidden transition-all duration-700 ease-in-out z-[100] 
          ${isRightPanelActive ? '-translate-x-full' : 'translate-x-0'}`}>
          
          <div className={`bg-gradient-to-r from-blue-600 to-indigo-800 text-white relative -left-full h-full w-[200%] transition-all duration-700
            ${isRightPanelActive ? 'translate-x-1/2' : 'translate-x-0'}`}>
            
            <div className={`absolute flex flex-col items-center justify-center px-10 text-center top-0 h-full w-1/2 transition-all duration-700
              ${isRightPanelActive ? 'translate-x-0' : '-translate-x-[20%]'}`}>
              <h1 className="text-4xl font-bold mb-6 text-white">Hey There!</h1>
              <p className="text-lg mb-10 text-white opacity-90 font-light">Шинэ аялалаа бидэнтэй хамт өнөөдөр эхлүүл</p>
              <button 
                onClick={() => setIsRightPanelActive(false)} 
                className="bg-transparent border-2 border-white text-white py-3 px-12 rounded-full font-bold uppercase hover:bg-white hover:text-blue-600 transition-all active:scale-95 cursor-pointer"
              >
                Нэвтрэх
              </button>
            </div>

            <div className={`absolute flex flex-col items-center justify-center px-10 text-center top-0 right-0 h-full w-1/2 transition-all duration-700 
              ${isRightPanelActive ? 'translate-x-[20%]' : 'translate-x-0'}`}>
              <h1 className="text-4xl font-bold mb-6 text-white">Тавтай морил!</h1>
              <p className="text-lg mb-10 text-white opacity-90 font-light">Хэрэв бүртгэлтэй бол нэвтэрч орно уу</p>
              <button 
                onClick={() => setIsRightPanelActive(true)} 
                className="bg-transparent border-2 border-white text-white py-3 px-12 rounded-full font-bold uppercase hover:bg-white hover:text-blue-600 transition-all active:scale-95 cursor-pointer"
              >
                Бүртгүүлэх
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;