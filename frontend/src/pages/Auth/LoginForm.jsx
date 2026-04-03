import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useForm } from '../../hooks/useForm';

const LoginForm = () => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const [values, handleChange] = useForm({ email: '', password: '' });
  const [showPasswordSetup, setShowPasswordSetup] = React.useState(false);
  const [setupEmail, setSetupEmail] = React.useState('');
  const [setupPassword, setSetupPassword] = React.useState('');
  const [setupPasswordConfirm, setSetupPasswordConfirm] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (response.ok) {
        console.log('Login successful, setting token and user');
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        console.log('Token saved:', data.token.substring(0, 20) + '...');
        window.dispatchEvent(new Event('authChanged'));
        navigate('/dashboard', { replace: true });
      } else if (data.needsPasswordSetup) {
        // Google user needs to set up a password first
        setSetupEmail(data.email);
        setShowPasswordSetup(true);
      } else if (response.status === 403) {
        alert(data.error || "Та эхлээд имэйлээ баталгаажуулна уу");
      } else {
        alert(data.error || "Алдаа гарлаа");
      }
    } catch (err) {
      alert("Сервертэй холбогдоход алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPassword = async (e) => {
    e.preventDefault();
    
    if (!setupPassword || setupPassword.length < 6) {
      alert("Нууц үг 6 орноос дээш байх ёстой");
      return;
    }

    if (setupPassword !== setupPasswordConfirm) {
      alert("Нууц үг таарахгүй байна");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert("Та эхлээд нэвтрэх ёстой");
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/users/set-password`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password: setupPassword }),
      });
      const data = await response.json();
      
      if (response.ok) {
        alert("Нууц үг амжилттай үүсгэгдлээ!");
        setShowPasswordSetup(false);
        setSetupPassword('');
        setSetupPasswordConfirm('');
        navigate('/dashboard', { replace: true });
      } else {
        alert(data.error || "Алдаа гарлаа");
      }
    } catch (err) {
      alert("Сервертэй холбогдоход алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    localStorage.clear();
    sessionStorage.clear();
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    window.location.href = `${baseUrl}/api/auth/google?state=login`;
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white flex flex-col items-center justify-center px-4 sm:px-12 h-full text-center">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-6">Нэвтрэх</h1>
      <button 
        type="button"
        onClick={handleGoogleLogin}
        className="flex items-center justify-center w-full max-w-[320px] bg-white border border-gray-300 rounded-full py-2.5 px-4 mb-4 text-xs sm:text-sm hover:bg-gray-50 transition-all active:scale-95 shadow-sm cursor-pointer"
      >
        <img src="https://www.svgrepo.com/show/355037/google.svg" className="w-5 h-5 mr-3" alt="Google" />
        <span className="font-semibold text-gray-700">Google-ээр үргэлжлүүлэх</span>
      </button>
      <div className="flex items-center w-full max-w-[320px] my-4">
        <div className="flex-grow border-t border-gray-200"></div>
        <span className="px-3 text-gray-400 text-xs uppercase font-medium tracking-widest">эсвэл</span>
        <div className="flex-grow border-t border-gray-200"></div>
      </div>
      <div className="w-full max-w-[320px] space-y-3">
        <Input name="email" type="email" placeholder="Имэйл хаяг" value={values.email} onChange={handleChange} required />
        <Input name="password" type="password" placeholder="Нууц үг" value={values.password} onChange={handleChange} required />
      </div>
      <div className="w-full max-w-[320px] text-right mt-2">
        <span onClick={() => navigate('/forgot-password')} className="text-xs text-gray-500 hover:text-blue-600 cursor-pointer transition-all font-medium">
          Нууц үгээ мартсан уу?
        </span>
      </div>
      <Button type="submit" disabled={loading} className="bg-gradient-to-r from-blue-600 to-indigo-700 w-full max-w-[320px] text-white rounded-full py-3.5 font-bold uppercase tracking-widest active:scale-95 shadow-lg mt-6 text-sm sm:text-base disabled:opacity-50">
        {loading ? 'Илгээж байна...' : 'Нэвтрэх'}
      </Button>

      {/* Password Setup Modal */}
      {showPasswordSetup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Нууц үг үүсгэх</h2>
            <p className="text-sm text-gray-600 mb-6">
              Та Google-аар бүртгүүлсэн байна. Дараа нь имэйл + нууц үгээр нэвтэрч чадахын тулд нууц үг үүсгээрэй.
            </p>
            
            <form onSubmit={handleSetupPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-2">Имэйл</label>
                <input
                  type="email"
                  value={setupEmail}
                  disabled
                  className="w-full px-4 py-3 bg-gray-100 text-gray-600 border border-gray-200 rounded-lg outline-none"
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-2">Шинэ нууц үг</label>
                <input
                  type="password"
                  placeholder="6 орноос дээш"
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-2">Нууц үг баталгаажуулах</label>
                <input
                  type="password"
                  placeholder="Нууц үг дахин оруулна уу"
                  value={setupPasswordConfirm}
                  onChange={(e) => setSetupPasswordConfirm(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordSetup(false);
                    setSetupPassword('');
                    setSetupPasswordConfirm('');
                    localStorage.removeItem('token');
                  }}
                  className="flex-1 bg-gray-200 text-gray-900 py-3 rounded-lg font-bold hover:bg-gray-300 transition-all"
                >
                  Болих
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  {loading ? 'Үүсгэж байна...' : 'Үүсгэх'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </form>
  );
};

export default LoginForm;