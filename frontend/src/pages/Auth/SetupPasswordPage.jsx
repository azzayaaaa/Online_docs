import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';

const SetupPasswordPage = () => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [userHasPassword, setUserHasPassword] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/auth');
      return;
    }

    const fetchUserData = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        setEmail(data.email);
        
        // If user already has a password, skip this page
        if (data.hasPassword) {
          setUserHasPassword(true);
          setTimeout(() => navigate('/dashboard'), 1000);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
      }
    };

    fetchUserData();
  }, [navigate, API_BASE_URL]);

  if (userHasPassword) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-blue-900">✅ Та аль хэдийн нууц үгтэй байна</h2>
          <p className="text-gray-600 mt-2">Dashboard руу буцаж байна...</p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password || password.length < 6) {
      setError('Нууц үг 6 орноос дээш байх ёстой');
      return;
    }

    if (password !== passwordConfirm) {
      setError('Нууц үг таарахгүй байна');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/users/set-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password })
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('passwordSetupComplete', 'true');
        navigate('/dashboard');
      } else {
        setError(data.error || 'Алдаа гарлаа');
      }
    } catch (err) {
      setError('Сервертэй холбогдоход алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    navigate('/dashboard');
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-2">🔐</h1>
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-4">Нууц үг үүсгэх</h2>
        
        <p className="text-center text-gray-600 mb-2">
          Google-аар бүртгүүлсэн хэрэглэгч та та нооц үг(код)г үүсгээрэй.
        </p>
        <p className="text-center text-sm text-gray-500 mb-8">
          Дараа нь имэйл + нууц үгээр нэвтэрч чадахын тулд.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">Имэйл хаяг</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-4 py-3 bg-gray-50 text-gray-600 border border-gray-300 rounded-lg outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">Шинэ нууц үг</label>
            <input
              type="password"
              placeholder="6 орноос дээш"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">Нууц үг баталгаажуулах</label>
            <input
              type="password"
              placeholder="Нууц үг дахин оруулна уу"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
              required
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 text-center">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-lg py-3.5 font-bold uppercase tracking-widest active:scale-95 shadow-lg text-sm disabled:opacity-50"
          >
            {loading ? '⏳ Үүсгэж байна...' : '✅ Нууц үг үүсгэх'}
          </Button>

          <button
            type="button"
            onClick={handleSkip}
            disabled={loading}
            className="w-full bg-gray-200 text-gray-900 rounded-lg py-3.5 font-bold uppercase tracking-widest active:scale-95 text-sm disabled:opacity-50 hover:bg-gray-300 transition-all"
          >
            ⏭️ Сүүлээр үүсгэх
          </button>
        </form>

        <p className="text-xs text-gray-500 text-center mt-6">
          💡 Та сүүлээр Settings-нээс нууц үг үүсгэж болно
        </p>
      </div>
    </div>
  );
};

export default SetupPasswordPage;
