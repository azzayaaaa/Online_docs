import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const res = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (res.ok) setStep(2);
    else alert("Имэйл олдсонгүй");
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return alert("Нууц үг таарахгүй байна");
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const res = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, newPassword })
    });
    if (res.ok) {
      alert("Амжилттай солигдлоо!");
      navigate('/auth');
    } else {
      alert("Код буруу эсвэл хугацаа дууссан");
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-200 p-4">
      <div className="bg-white p-10 rounded-[30px] shadow-2xl w-full max-w-[400px]">
        {step === 1 && (
          <form onSubmit={handleSendOTP} className="text-center">
            <h2 className="text-2xl font-bold mb-4">Нууц үг сэргээх</h2>
            <p className="text-gray-500 mb-6 text-sm">Бүртгэлтэй имэйл хаягаа оруулна уу.</p>
            <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Button type="submit" className="w-full mt-6 bg-blue-600 text-white rounded-full py-3 shadow-lg">Код илгээх</Button>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={(e) => { e.preventDefault(); setStep(3); }} className="text-center">
            <h2 className="text-2xl font-bold mb-4">Код баталгаажуулах</h2>
            <p className="text-gray-500 mb-6 text-sm">{email} хаяг руу очсон кодыг оруул.</p>
            <Input type="text" placeholder="6 оронтой код" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength="6" required />
            <Button type="submit" className="w-full mt-6 bg-blue-600 text-white rounded-full py-3 shadow-lg">Үргэлжлүүлэх</Button>
          </form>
        )}
        {step === 3 && (
          <form onSubmit={handleReset} className="text-center">
            <h2 className="text-2xl font-bold mb-4">Шинэ нууц үг</h2>
            <div className="space-y-4 text-left">
              <Input type="password" placeholder="Шинэ нууц үг" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              <Input type="password" placeholder="Нууц үг давтах" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full mt-6 bg-green-600 text-white rounded-full py-3 shadow-lg">Нууц үг солих</Button>
          </form>
        )}
        <button onClick={() => navigate('/auth')} className="mt-6 text-gray-500 hover:text-blue-600 text-sm font-medium w-full">Буцах</button>
      </div>
    </div>
  );
};

export default ForgotPassword;