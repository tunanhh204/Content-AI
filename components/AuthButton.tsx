import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { toast } from 'react-hot-toast';

const AuthButton: React.FC = () => {
  const [user, loading, error] = useAuthState(auth);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success("Đăng nhập thành công!");
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        console.log("User closed the login popup.");
        return;
      }
      
      if (err.code === 'auth/popup-blocked') {
        toast.error("Cửa sổ đăng nhập bị chặn. Vui lòng cho phép popup.");
        return;
      }

      if (err.code === 'auth/cancelled-popup-request') {
        return;
      }

      console.error("Login failed", err);
      toast.error("Đăng nhập thất bại. Vui lòng thử lại.");
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      setShowLogoutConfirm(false);
      toast.success("Đã đăng xuất thành công");
    } catch (err) {
      console.error("Logout failed", err);
      toast.error("Đăng xuất thất bại");
    }
  };

  if (loading) {
    return <div className="text-sm text-slate-500">Loading...</div>;
  }

  if (user) {
    return (
      <>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{user.displayName}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{user.email}</span>
          </div>
          {user.photoURL && (
            <img 
              src={user.photoURL} 
              alt={user.displayName || "User"} 
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700"
              referrerPolicy="no-referrer"
            />
          )}
          <button 
            onClick={handleLogoutClick}
            className="text-sm text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium"
          >
            Đăng xuất
          </button>
        </div>

        {/* Logout Confirmation Modal */}
        {showLogoutConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-700 transform transition-all scale-100 animate-scale-in">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Đăng xuất?</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?</p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg font-medium transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={confirmLogout}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium shadow-md transition-colors"
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button 
      onClick={handleLogin}
      className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg transition-colors shadow-sm"
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      <span>Đăng nhập với Google</span>
    </button>
  );
};

export default AuthButton;
