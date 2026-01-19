import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import {
  Shield, LogOut, Users, Home, UserPlus, Trash2,
  ChevronRight, RefreshCw, AlertTriangle, Settings, Lock, Search, KeyRound,
  Wallet, Clock, CheckCircle, XCircle, DollarSign
} from 'lucide-react';

export default function AdminDashboard() {
  const { admin, logout, isLoggedIn } = useAdmin();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [families, setFamilies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [familyDetails, setFamilyDetails] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showPinChange, setShowPinChange] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [resetPinUser, setResetPinUser] = useState(null);
  const [resetPinValue, setResetPinValue] = useState('');
  const [resetPinError, setResetPinError] = useState('');
  const [resetPinSuccess, setResetPinSuccess] = useState(false);
  const [resettingPin, setResettingPin] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalStats, setWithdrawalStats] = useState(null);
  const [withdrawalFilter, setWithdrawalFilter] = useState('all');
  const [showWithdrawals, setShowWithdrawals] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/admin', { replace: true });
      return;
    }
    loadData();
  }, [isLoggedIn]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, familiesRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/families')
      ]);

      const statsData = await statsRes.json();
      const familiesData = await familiesRes.json();

      setStats(statsData);
      setFamilies(familiesData);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFamilyDetails = async (familyId) => {
    try {
      const res = await fetch(`/api/admin/families/${familyId}`);
      const data = await res.json();
      setFamilyDetails(data);
      setSelectedFamily(familyId);
    } catch (error) {
      console.error('Error loading family details:', error);
    }
  };

  const loadWithdrawals = async (status = null) => {
    try {
      const url = status && status !== 'all'
        ? `/api/admin/withdrawals?status=${status}`
        : '/api/admin/withdrawals';
      const res = await fetch(url);
      const data = await res.json();
      setWithdrawals(data.withdrawals || []);
      setWithdrawalStats(data.stats);
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    }
  };

  const handleDeleteFamily = async (familyId) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/families/${familyId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setFamilies(families.filter(f => f.id !== familyId));
        setShowDeleteConfirm(null);
        setSelectedFamily(null);
        setFamilyDetails(null);
        loadData(); // Refresh stats
      }
    } catch (error) {
      console.error('Error deleting family:', error);
    } finally {
      setDeleting(false);
    }
  };

  const handleChangePin = async () => {
    setPinError('');
    setPinSuccess(false);

    if (!currentPin || !newPin || !confirmPin) {
      setPinError('All fields are required');
      return;
    }

    if (newPin.length < 4) {
      setPinError('New PIN must be at least 4 digits');
      return;
    }

    if (newPin !== confirmPin) {
      setPinError('New PINs do not match');
      return;
    }

    setChangingPin(true);
    try {
      const res = await fetch('/api/admin/change-pin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: admin.id,
          currentPin,
          newPin
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to change PIN');
      }

      setPinSuccess(true);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setTimeout(() => {
        setShowPinChange(false);
        setPinSuccess(false);
      }, 2000);
    } catch (error) {
      setPinError(error.message);
    } finally {
      setChangingPin(false);
    }
  };

  const handleResetUserPin = async () => {
    setResetPinError('');
    setResetPinSuccess(false);

    if (!resetPinValue || resetPinValue.length < 4) {
      setResetPinError('PIN must be at least 4 digits');
      return;
    }

    setResettingPin(true);
    try {
      const res = await fetch(`/api/admin/users/${resetPinUser.id}/reset-pin`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPin: resetPinValue })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to reset PIN');
      }

      setResetPinSuccess(true);
      setResetPinValue('');
      setTimeout(() => {
        setResetPinUser(null);
        setResetPinSuccess(false);
      }, 2000);
    } catch (error) {
      setResetPinError(error.message);
    } finally {
      setResettingPin(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin', { replace: true });
  };

  if (!isLoggedIn) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-romi-black flex items-center justify-center">
        <RefreshCw size={32} className="animate-spin text-romi-red" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-romi-black">
      {/* Header */}
      <div className="bg-romi-dark border-b border-romi-gray/30 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield size={24} className="text-romi-red" />
          <div>
            <h1 className="font-bold text-lg">Admin Panel</h1>
            <p className="text-xs text-romi-gray">{admin?.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowPinChange(true)}
            className="flex items-center gap-2 text-romi-gray hover:text-white transition-colors"
          >
            <Settings size={18} />
            <span className="text-sm">Change PIN</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-romi-gray hover:text-white transition-colors"
          >
            <LogOut size={18} />
            <span className="text-sm">Logout</span>
          </button>
        </div>
      </div>

      <div className="p-4 max-w-4xl mx-auto">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard
            icon={<Home size={20} />}
            label="Families"
            value={stats?.totalFamilies || 0}
            color="blue"
          />
          <StatCard
            icon={<Users size={20} />}
            label="Total Users"
            value={stats?.totalUsers || 0}
            color="green"
          />
          <StatCard
            icon={<UserPlus size={20} />}
            label="New (7d)"
            value={stats?.recentFamilies || 0}
            color="yellow"
          />
          <StatCard
            icon={<Users size={20} />}
            label="Children"
            value={stats?.totalChildren || 0}
            color="purple"
          />
        </div>

        {/* Families List */}
        <div className="bg-romi-dark rounded-xl overflow-hidden">
          <div className="p-4 border-b border-romi-gray/30 flex items-center justify-between">
            <h2 className="font-bold text-lg">Families</h2>
            <button
              onClick={loadData}
              className="text-romi-gray hover:text-white transition-colors"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {/* Search Input */}
          <div className="p-4 border-b border-romi-gray/30">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-romi-gray" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or code..."
                className="w-full bg-black/30 border border-romi-gray/50 rounded-lg p-2 pl-10 text-sm focus:border-romi-red focus:outline-none"
              />
            </div>
          </div>

          {families.length === 0 ? (
            <div className="p-8 text-center text-romi-gray">
              No families registered yet
            </div>
          ) : (
            <div className="divide-y divide-romi-gray/30">
              {families
                .filter(family => {
                  if (!searchTerm) return true;
                  const term = searchTerm.toLowerCase();
                  return family.name.toLowerCase().includes(term) ||
                         family.code.toLowerCase().includes(term);
                })
                .map(family => (
                <div
                  key={family.id}
                  className="p-4 hover:bg-romi-gray/10 transition-colors cursor-pointer"
                  onClick={() => loadFamilyDetails(family.id)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{family.name}</p>
                      <p className="text-sm text-romi-gray">
                        Code: <span className="font-mono text-romi-red">{family.code}</span>
                        {' • '}
                        {family.parentCount} parents, {family.childCount} children
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-romi-gray">
                        {new Date(family.created_at).toLocaleDateString('he-IL')}
                      </span>
                      <ChevronRight size={18} className="text-romi-gray" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Withdrawals Section */}
        <div className="bg-romi-dark rounded-xl overflow-hidden mt-6">
          <div
            className="p-4 border-b border-romi-gray/30 flex items-center justify-between cursor-pointer"
            onClick={() => {
              if (!showWithdrawals) {
                loadWithdrawals();
              }
              setShowWithdrawals(!showWithdrawals);
            }}
          >
            <div className="flex items-center gap-2">
              <Wallet size={20} className="text-romi-red" />
              <h2 className="font-bold text-lg">Withdrawals</h2>
              {withdrawalStats?.pendingCount > 0 && (
                <span className="bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded-full">
                  {withdrawalStats.pendingCount} pending
                </span>
              )}
            </div>
            <ChevronRight
              size={20}
              className={`text-romi-gray transition-transform ${showWithdrawals ? 'rotate-90' : ''}`}
            />
          </div>

          {showWithdrawals && (
            <div>
              {/* Stats Summary */}
              {withdrawalStats && (
                <div className="grid grid-cols-3 gap-2 p-4 border-b border-romi-gray/30">
                  <div className="text-center">
                    <p className="text-yellow-400 font-bold">{withdrawalStats.totalPending || 0} R$</p>
                    <p className="text-xs text-romi-gray">Pending</p>
                  </div>
                  <div className="text-center">
                    <p className="text-blue-400 font-bold">{withdrawalStats.totalApproved || 0} R$</p>
                    <p className="text-xs text-romi-gray">Approved</p>
                  </div>
                  <div className="text-center">
                    <p className="text-green-400 font-bold">{withdrawalStats.totalPaid || 0} R$</p>
                    <p className="text-xs text-romi-gray">Paid</p>
                  </div>
                </div>
              )}

              {/* Filter Buttons */}
              <div className="flex gap-2 p-4 border-b border-romi-gray/30">
                {['all', 'pending', 'approved', 'completed', 'rejected'].map(filter => (
                  <button
                    key={filter}
                    onClick={() => {
                      setWithdrawalFilter(filter);
                      loadWithdrawals(filter);
                    }}
                    className={`px-3 py-1 rounded-lg text-sm capitalize transition-colors ${
                      withdrawalFilter === filter
                        ? 'bg-romi-red text-white'
                        : 'bg-romi-gray/20 text-romi-gray hover:bg-romi-gray/30'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Withdrawals List */}
              {withdrawals.length === 0 ? (
                <div className="p-8 text-center text-romi-gray">
                  No withdrawals found
                </div>
              ) : (
                <div className="divide-y divide-romi-gray/30 max-h-96 overflow-y-auto">
                  {withdrawals.map(w => (
                    <div key={w.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{w.userName}</p>
                          <p className="text-xs text-romi-gray">{w.familyName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-roblox-green">{w.amount_robux} R$</p>
                          <div className="flex items-center gap-1 justify-end">
                            {w.status === 'pending' && <Clock size={12} className="text-yellow-400" />}
                            {w.status === 'approved' && <CheckCircle size={12} className="text-blue-400" />}
                            {w.status === 'completed' && <DollarSign size={12} className="text-green-400" />}
                            {w.status === 'rejected' && <XCircle size={12} className="text-red-400" />}
                            <span className={`text-xs capitalize ${
                              w.status === 'pending' ? 'text-yellow-400' :
                              w.status === 'approved' ? 'text-blue-400' :
                              w.status === 'completed' ? 'text-green-400' :
                              'text-red-400'
                            }`}>
                              {w.status}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-romi-gray mt-1">
                        {new Date(w.requested_at).toLocaleString('he-IL')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Family Details Modal */}
      {selectedFamily && familyDetails && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-romi-dark w-full max-w-lg rounded-2xl overflow-hidden max-h-[80vh] overflow-y-auto">
            <div className="p-4 border-b border-romi-gray/30 flex items-center justify-between">
              <h3 className="font-bold text-lg">{familyDetails.family.name}</h3>
              <button
                onClick={() => {
                  setSelectedFamily(null);
                  setFamilyDetails(null);
                }}
                className="text-romi-gray hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Family Info */}
              <div className="bg-black/30 rounded-xl p-4">
                <p className="text-sm text-romi-gray mb-1">Family Code</p>
                <p className="text-xl font-mono font-bold text-romi-red">{familyDetails.family.code}</p>
                <p className="text-xs text-romi-gray mt-2">
                  Created: {new Date(familyDetails.family.created_at).toLocaleString('he-IL')}
                </p>
              </div>

              {/* Users */}
              <div>
                <p className="text-sm text-romi-gray mb-2">Users ({familyDetails.users.length})</p>
                <div className="space-y-2">
                  {familyDetails.users.map(user => (
                    <div key={user.id} className="bg-black/30 rounded-lg p-3 flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium">{user.name}</p>
                        <p className="text-xs text-romi-gray">{user.role === 'parent' ? 'Parent' : 'Child'}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {user.role === 'child' && user.available !== null && (
                          <div className="text-right">
                            <p className="text-sm text-roblox-green">{user.available} R$</p>
                            <p className="text-xs text-romi-gray">available</p>
                          </div>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setResetPinUser(user);
                          }}
                          className="p-2 text-romi-gray hover:text-romi-red transition-colors"
                          title="Reset PIN"
                        >
                          <KeyRound size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delete Button */}
              <button
                onClick={() => setShowDeleteConfirm(selectedFamily)}
                className="w-full bg-red-600/20 border border-red-600/50 text-red-400 font-medium py-3 rounded-xl hover:bg-red-600/30 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 size={18} />
                Delete Family
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4">
          <div className="bg-romi-dark w-full max-w-sm rounded-2xl p-6">
            <div className="flex items-center justify-center mb-4">
              <AlertTriangle size={48} className="text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-center mb-2">Delete Family?</h3>
            <p className="text-romi-gray text-center mb-6">
              This will permanently delete the family and all its data including users, tasks, and balances.
              This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                disabled={deleting}
                className="flex-1 bg-romi-gray/30 hover:bg-romi-gray/50 py-3 rounded-xl font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteFamily(showDeleteConfirm)}
                disabled={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change PIN Modal */}
      {showPinChange && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4">
          <div className="bg-romi-dark w-full max-w-sm rounded-2xl p-6">
            <div className="flex items-center justify-center mb-4">
              <Lock size={48} className="text-romi-red" />
            </div>
            <h3 className="text-xl font-bold text-center mb-6">Change Admin PIN</h3>

            {pinSuccess ? (
              <div className="text-center text-green-400 py-4">
                PIN changed successfully!
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-romi-gray mb-1">Current PIN</label>
                  <input
                    type="password"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter current PIN"
                    className="w-full bg-black/30 border border-romi-gray/50 rounded-xl p-3 focus:border-romi-red focus:outline-none"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm text-romi-gray mb-1">New PIN</label>
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter new PIN (min 4 digits)"
                    className="w-full bg-black/30 border border-romi-gray/50 rounded-xl p-3 focus:border-romi-red focus:outline-none"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm text-romi-gray mb-1">Confirm New PIN</label>
                  <input
                    type="password"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Confirm new PIN"
                    className="w-full bg-black/30 border border-romi-gray/50 rounded-xl p-3 focus:border-romi-red focus:outline-none"
                    dir="ltr"
                  />
                </div>

                {pinError && (
                  <p className="text-red-400 text-sm text-center">{pinError}</p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowPinChange(false);
                      setCurrentPin('');
                      setNewPin('');
                      setConfirmPin('');
                      setPinError('');
                    }}
                    disabled={changingPin}
                    className="flex-1 bg-romi-gray/30 hover:bg-romi-gray/50 py-3 rounded-xl font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleChangePin}
                    disabled={changingPin}
                    className="flex-1 bg-romi-red hover:bg-red-700 py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
                  >
                    {changingPin ? 'Changing...' : 'Change PIN'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reset User PIN Modal */}
      {resetPinUser && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4">
          <div className="bg-romi-dark w-full max-w-sm rounded-2xl p-6">
            <div className="flex items-center justify-center mb-4">
              <KeyRound size={48} className="text-romi-red" />
            </div>
            <h3 className="text-xl font-bold text-center mb-2">Reset PIN</h3>
            <p className="text-romi-gray text-center mb-6">
              Set a new PIN for <span className="text-white font-medium">{resetPinUser.name}</span>
            </p>

            {resetPinSuccess ? (
              <div className="text-center text-green-400 py-4">
                PIN reset successfully!
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-romi-gray mb-1">New PIN</label>
                  <input
                    type="password"
                    value={resetPinValue}
                    onChange={(e) => setResetPinValue(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter new PIN (min 4 digits)"
                    className="w-full bg-black/30 border border-romi-gray/50 rounded-xl p-3 focus:border-romi-red focus:outline-none"
                    dir="ltr"
                  />
                </div>

                {resetPinError && (
                  <p className="text-red-400 text-sm text-center">{resetPinError}</p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setResetPinUser(null);
                      setResetPinValue('');
                      setResetPinError('');
                    }}
                    disabled={resettingPin}
                    className="flex-1 bg-romi-gray/30 hover:bg-romi-gray/50 py-3 rounded-xl font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetUserPin}
                    disabled={resettingPin}
                    className="flex-1 bg-romi-red hover:bg-red-700 py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
                  >
                    {resettingPin ? 'Resetting...' : 'Reset PIN'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colorClasses = {
    blue: 'bg-blue-600/20 border-blue-600/50 text-blue-400',
    green: 'bg-green-600/20 border-green-600/50 text-green-400',
    yellow: 'bg-yellow-600/20 border-yellow-600/50 text-yellow-400',
    purple: 'bg-purple-600/20 border-purple-600/50 text-purple-400',
  };

  return (
    <div className={`rounded-xl p-4 border ${colorClasses[color]}`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs opacity-80">{label}</span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
