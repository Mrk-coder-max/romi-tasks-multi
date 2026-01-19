import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { Shield, Lock, User } from 'lucide-react';

export default function AdminLogin() {
  const { login, isLoggedIn } = useAdmin();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  if (isLoggedIn) {
    navigate('/admin/dashboard', { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username || !pin) {
      setError('יש למלא את כל השדות');
      return;
    }

    setLoading(true);
    setError('');

    const result = await login(username, pin);
    if (result.success) {
      navigate('/admin/dashboard', { replace: true });
    } else {
      setError(result.error);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
      <div className="w-20 h-20 rounded-full bg-romi-red/20 border-2 border-romi-red flex items-center justify-center mb-6">
        <Shield size={40} className="text-romi-red" />
      </div>

      <h1 className="text-2xl font-bold mb-2 text-white">Admin Panel</h1>
      <p className="text-romi-gray mb-8">RomiTasks System Administration</p>

      <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-4">
        <div>
          <label className="block text-sm text-romi-gray mb-1">Username</label>
          <div className="relative">
            <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-romi-gray" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full bg-romi-dark border border-romi-gray rounded-xl p-3 pl-10 focus:border-romi-red focus:outline-none"
              dir="ltr"
              autoComplete="username"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm text-romi-gray mb-1">PIN</label>
          <div className="relative">
            <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-romi-gray" />
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="******"
              className="w-full bg-romi-dark border border-romi-gray rounded-xl p-3 pl-10 focus:border-romi-red focus:outline-none tracking-widest"
              dir="ltr"
              autoComplete="current-password"
            />
          </div>
        </div>

        {error && (
          <p className="text-romi-red text-sm text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-romi-red hover:bg-red-700 text-white font-bold py-4 rounded-xl disabled:opacity-50 transition-colors"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <a
        href="/login"
        className="mt-8 text-romi-gray hover:text-white text-sm transition-colors"
      >
        ← Back to Family Login
      </a>
    </div>
  );
}
