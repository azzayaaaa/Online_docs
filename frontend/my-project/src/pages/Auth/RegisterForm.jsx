import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useForm } from '../../hooks/useForm';

const RegisterForm = () => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const [values, handleChange] = useForm({ username: '', email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('Register form submitted:', values);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      
      console.log('Register response status:', response.status);
      const data = await response.json();
      console.log('Register response data:', data);
      
      if (response.ok) {
        console.log('Register successful, redirecting to OTP verification');
        window.location.href = `/verify-otp?email=${encodeURIComponent(values.email)}`;
      } else {
        console.log('Register failed:', data.error);
        alert(data.error || "Алдаа гарлаа");
      }
    } catch (err) {
      console.error('Register error:', err);
      alert("Сервер асахгүй байна!");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white flex flex-col items-center justify-center px-4 sm:px-12 h-full text-center">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-6">Бүртгүүлэх</h1>
      
      <button 
        type="button"
        onClick={() => {
          const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          window.location.href = `${baseUrl}/api/auth/google?state=register`;
        }}
        className="flex items-center justify-center w-full max-w-[320px] bg-white border border-gray-300 rounded-full py-2.5 px-4 mb-4 text-xs sm:text-sm hover:bg-gray-50 transition-all active:scale-95 shadow-sm cursor-pointer"
      >
        <img src="https://www.svgrepo.com/show/355037/google.svg" className="w-5 h-5 mr-3" alt="Google" />
        <span className="font-semibold text-gray-700">Google-ээр бүртгүүлэх</span>
      </button>

      <div className="flex items-center w-full max-w-[320px] my-4">
        <div className="flex-grow border-t border-gray-200"></div>
        <span className="px-3 text-gray-400 text-xs uppercase font-medium tracking-widest">эсвэл</span>
        <div className="flex-grow border-t border-gray-200"></div>
      </div>

      <div className="w-full max-w-[320px] space-y-3">
        <Input name="username" type="text" placeholder="Нэр" value={values.username} onChange={handleChange} required />
        <Input name="email" type="email" placeholder="Имэйл хаяг" value={values.email} onChange={handleChange} required />
        <Input name="password" type="password" placeholder="Нууц үг" value={values.password} onChange={handleChange} required />
      </div>

      <Button type="submit" className="bg-gradient-to-r from-blue-600 to-indigo-700 w-full max-w-[320px] text-white rounded-full py-3.5 font-bold uppercase tracking-widest active:scale-95 shadow-lg mt-6 text-sm sm:text-base">
        Бүртгэл үүсгэх
      </Button>
    </form>
  );
};

export default RegisterForm;