import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/common/Button';

const OTPVerify = () => {
  const [code, setCode] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  
  const queryParams = new URLSearchParams(location.search);
  const emailFromUrl = queryParams.get('email');
  const emailFromState = location.state?.email;
  const email = emailFromUrl || emailFromState;

  useEffect(() => {
    if (!email) {
      navigate('/auth');
    }
  }, [email, navigate]);

  const handleVerify = async (e) => {
    e.preventDefault();
    try {
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const res = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        console.log('✅ OTP verified, setting token and user');
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        console.log('📝 Token saved:', data.token.substring(0, 20) + '...');
        // Dispatch custom event to trigger App.jsx auth state update
        window.dispatchEvent(new Event('authChanged'));
        // Use navigate instead of window.location.href for SPA
        navigate('/dashboard', { replace: true });
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("Сервертэй холбогдоход алдаа гарлаа");
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-200 p-4">
      <div className="bg-white p-10 rounded-[30px] shadow-2xl w-full max-w-[400px] text-center">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-4">Баталгаажуулах</h1>
        <p className="text-gray-500 mb-8">
          <span className="font-semibold text-blue-600">{email}</span> хаяг руу илгээсэн 6 оронтой кодыг оруулна уу.
        </p>
        
        <form onSubmit={handleVerify} className="space-y-6">
          <input 
            type="text" 
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength="6"
            placeholder="000000"
            className="w-full border-2 border-gray-100 p-4 rounded-2xl text-center text-3xl tracking-[10px] font-bold focus:border-blue-600 outline-none transition-all"
            required
          />
          
          <Button type="submit" className="bg-gradient-to-r from-blue-600 to-indigo-700 w-full text-white rounded-full py-4 font-bold uppercase tracking-widest active:scale-95 shadow-lg">
            Баталгаажуулах
          </Button>
        </form>
        
        <button 
          onClick={() => navigate('/auth')}
          className="mt-6 text-gray-500 hover:text-blue-600 font-medium transition-all cursor-pointer"
        >
          Буцах
        </button>
      </div>
    </div>
  );
};

export default OTPVerify;