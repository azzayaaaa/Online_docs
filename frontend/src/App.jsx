// App.js
import React, { useState, useEffect, useMemo } from 'react';
import { createBrowserRouter, RouterProvider, Navigate, useParams, Outlet } from 'react-router-dom';
import AuthPage from './pages/Auth/AuthPage';
import OTPVerify from './pages/Auth/OTPVerify';
import ForgotPassword from './pages/Auth/ForgotPassword';
import SetupPasswordPage from './pages/Auth/SetupPasswordPage';
import Dashboard from './pages/Dashboard/Dashboard';
import EditorPage from './pages/Dashboard/EditorPage';
import SettingsPage from './pages/Dashboard/SettingsPage';
import ErrorPage from './components/common/ErrorPage';

const App = () => {
  // 1. Апп ачаалагдах үед URL-аас токен байгаа эсэхийг ШУУД шалгах
  const checkInitialAuth = () => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get('token');
    const userFromUrl = params.get('user');

    console.log('🔍 checkInitialAuth called - URL:', window.location.href);
    console.log('   Token from URL:', tokenFromUrl ? '✅ Found' : '❌ Not found');

    if (tokenFromUrl && tokenFromUrl !== 'undefined') {
      console.log('✅ Found token from URL, storing...');
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('token', tokenFromUrl);
      if (userFromUrl && userFromUrl !== 'undefined') {
        try {
          const parsedUser = JSON.parse(decodeURIComponent(userFromUrl));
          localStorage.setItem('user', JSON.stringify(parsedUser));
          console.log('👤 User stored:', parsedUser);
        } catch (err) {
          console.error('❌ Failed to parse user:', err);
          localStorage.setItem('user', decodeURIComponent(userFromUrl));
        }
      }
      // URL-аас токен авсан бол тэр дороо true буцаана
      console.log('✅ Auth state set to true from URL token');
      return true;
    }
    // Үгүй бол localStorage-оо шалгана
    const token = localStorage.getItem('token');
    console.log('👤 Auth check - Token from localStorage:', token ? '✅ Found' : '❌ Not found');
    return token !== null;
  };

  const [isAuth, setIsAuth] = useState(checkInitialAuth);

  // ✅ Apply saved theme on app load
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    console.log('🎨 Theme applied on load:', savedTheme);
  }, []);

  const EditorPageWrapper = () => {
    const { docId } = useParams();
    return <EditorPage key={docId} />;
  };

  const router = useMemo(() => {
    return createBrowserRouter(
      [
        { 
          path: '/', 
          element: <Outlet />,
          errorElement: <ErrorPage />,
          children: [
            { index: true, element: <Navigate to={isAuth ? '/dashboard' : '/auth'} /> },
            { path: 'login', element: <Navigate to='/auth' /> },
            { path: 'auth', element: isAuth ? <Navigate to='/dashboard' /> : <AuthPage /> },
            { path: 'verify-otp', element: isAuth ? <Navigate to='/dashboard' /> : <OTPVerify /> },
            { path: 'forgot-password', element: <ForgotPassword /> },
            { path: 'setup-password', element: isAuth ? <SetupPasswordPage /> : <Navigate to='/auth' /> },
            { path: 'dashboard', element: isAuth ? <Dashboard /> : <Navigate to='/auth' /> },
            { path: 'settings', element: isAuth ? <SettingsPage /> : <Navigate to='/auth' /> },
            { path: 'editor/:docId', element: isAuth ? <EditorPageWrapper /> : <Navigate to='/auth' /> },
            { path: '*', element: isAuth ? <Navigate to='/dashboard' /> : <Navigate to='/auth' /> },
          ]
        },
      ],
      {
        future: {
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        },
      }
    );
  }, [isAuth]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('token')) {
      console.log('🧹 Cleaning up URL from query params...');
      // URL-аас токен уншигдсан бол URL-аа цэвэрлэнэ
      window.history.replaceState({}, '', window.location.pathname);
    }

    // Function to check and update auth state
    const checkAuthState = () => {
      const token = localStorage.getItem('token');
      setIsAuth(token !== null);
      console.log('🔄 Auth state updated:', token ? '✅ Authenticated' : '❌ Not authenticated');
    };

    // Listen for storage changes (from other tabs)
    window.addEventListener('storage', checkAuthState);
    
    // Listen for custom authChanged event (from same tab)
    window.addEventListener('authChanged', () => {
      console.log('🔄 authChanged event fired');
      checkAuthState();
    });

    return () => {
      window.removeEventListener('storage', checkAuthState);
      window.removeEventListener('authChanged', checkAuthState);
    };
  }, []);

  return <RouterProvider router={router} />;
};

export default App;