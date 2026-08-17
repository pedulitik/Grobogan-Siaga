'use client';

import React, { useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { UserProfile } from '@/lib/types';
import { Lock, Mail, User, ShieldCheck, Store, Zap, ArrowRight } from 'lucide-react';
import { DEFAULT_ADMIN, DEFAULT_MITRA, setLocalAuthUser } from '@/lib/authHelper';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'mitra' | 'admin'>('mitra');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 1-Click Quick Default Login
  const handleQuickLogin = (defaultProfile: UserProfile) => {
    setLoading(true);
    setLocalAuthUser(defaultProfile);
    if (defaultProfile.role === 'admin') {
      window.location.href = '/dashboard/admin';
    } else {
      window.location.href = '/dashboard/mitra';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const cleanEmail = email.trim().toLowerCase();

    // Check if logging in with default credentials directly
    if (cleanEmail === 'admin@grobogan.go.id' || cleanEmail === 'admin@gmail.com') {
      const adminProfile: UserProfile = {
        ...DEFAULT_ADMIN,
        email: cleanEmail,
        name: name.trim() || 'Super Admin Grobogan',
      };
      setLocalAuthUser(adminProfile);
      window.location.href = '/dashboard/admin';
      return;
    }

    if (cleanEmail === 'mitra@grobogan.go.id' || cleanEmail === 'mitra@gmail.com') {
      const mitraProfile: UserProfile = {
        ...DEFAULT_MITRA,
        email: cleanEmail,
        name: name.trim() || 'Mitra Usaha Grobogan',
      };
      setLocalAuthUser(mitraProfile);
      window.location.href = '/dashboard/mitra';
      return;
    }

    try {
      if (isRegister) {
        let userUid = 'user-' + Date.now();
        let userEmail = cleanEmail;

        try {
          const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          userUid = userCredential.user.uid;
          userEmail = userCredential.user.email || cleanEmail;
        } catch (firebaseErr: any) {
          // If Firebase Auth operation-not-allowed, fallback smoothly to local profile
          console.warn('Firebase register error, using fallback profile:', firebaseErr);
          if (firebaseErr.code !== 'auth/operation-not-allowed') {
            throw firebaseErr;
          }
        }
        
        // Auto assign admin if selected or if admin email
        const assignedRole: 'admin' | 'mitra' = (role === 'admin' || cleanEmail.startsWith('admin@') || cleanEmail === 'pedulitik@gmail.com') ? 'admin' : 'mitra';

        const newProfile: UserProfile = {
          uid: userUid,
          email: userEmail,
          name: name.trim() || (assignedRole === 'admin' ? 'Administrator' : 'Mitra Grobogan'),
          role: assignedRole,
          createdAt: Date.now(),
        };

        try {
          await setDoc(doc(db, 'users', userUid), newProfile);
        } catch (dbErr) {
          console.warn('Firestore setDoc warning:', dbErr);
        }

        setLocalAuthUser(newProfile);
        
        if (assignedRole === 'admin') {
          window.location.href = '/dashboard/admin';
        } else {
          window.location.href = '/dashboard/mitra';
        }
      } else {
        try {
          const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
          const user = userCredential.user;
          
          const docRef = await getDoc(doc(db, 'users', user.uid));
          if (docRef.exists()) {
            const profile = docRef.data() as UserProfile;
            setLocalAuthUser(profile);
            if (profile.role === 'admin' || cleanEmail.startsWith('admin@') || cleanEmail === 'pedulitik@gmail.com') {
              window.location.href = '/dashboard/admin';
            } else {
              window.location.href = '/dashboard/mitra';
            }
          } else {
            const isUserAdmin = cleanEmail.startsWith('admin@') || cleanEmail === 'pedulitik@gmail.com';
            const defaultProfile: UserProfile = {
              uid: user.uid,
              email: user.email || cleanEmail,
              name: isUserAdmin ? 'Administrator' : 'Pengguna',
              role: isUserAdmin ? 'admin' : 'mitra',
              createdAt: Date.now(),
            };
            await setDoc(doc(db, 'users', user.uid), defaultProfile);
            setLocalAuthUser(defaultProfile);
            window.location.href = isUserAdmin ? '/dashboard/admin' : '/dashboard/mitra';
          }
        } catch (firebaseErr: any) {
          // If operation not allowed or fallback login
          if (firebaseErr.code === 'auth/operation-not-allowed') {
            const isUserAdmin = cleanEmail.startsWith('admin@') || cleanEmail === 'pedulitik@gmail.com' || cleanEmail.includes('admin');
            const fallbackProfile: UserProfile = {
              uid: 'fallback-' + Date.now(),
              email: cleanEmail,
              name: isUserAdmin ? 'Administrator' : 'Mitra Grobogan',
              role: isUserAdmin ? 'admin' : 'mitra',
              createdAt: Date.now(),
            };
            setLocalAuthUser(fallbackProfile);
            window.location.href = isUserAdmin ? '/dashboard/admin' : '/dashboard/mitra';
            return;
          }
          throw firebaseErr;
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Email atau kata sandi tidak sesuai. Silakan klik tombol "Login Cepat Default" di bawah atau klik tab Daftar.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Email sudah terdaftar. Silakan pilih tab Masuk.');
      } else if (err.code === 'auth/weak-password') {
        setError('Kata sandi minimal 6 karakter.');
      } else {
        setError(err.message || 'Terjadi kesalahan saat autentikasi.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex-1 flex items-center justify-center bg-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-slate-200">
        
        {/* Quick 1-Click Demo Login Banner */}
        <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border border-red-200 shadow-sm">
          <div className="flex items-center gap-2 text-red-800 font-bold text-xs uppercase tracking-wider mb-2">
            <Zap className="w-4 h-4 text-red-600 fill-red-600" />
            Akses Cepat Akun Default
          </div>
          <p className="text-xs text-slate-600 mb-3">
            Klik tombol instan di bawah ini untuk langsung masuk tanpa perlu repot mengetik:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin(DEFAULT_ADMIN)}
              className="flex items-center justify-between px-3 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Login Admin
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin(DEFAULT_MITRA)}
              className="flex items-center justify-between px-3 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
            >
              <span className="flex items-center gap-1.5">
                <Store className="w-4 h-4" />
                Login Mitra
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative flex py-2 items-center mb-4">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-3 text-xs uppercase text-slate-400 font-bold tracking-wider">Atau Form Manual</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {/* Toggle Mode */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
              !isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
              isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl p-3.5">
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Pilih Peran Akun</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('mitra')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      role === 'mitra'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    Mitra Fasilitas
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      role === 'admin'
                        ? 'border-red-600 bg-red-50 text-red-700 ring-2 ring-red-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin (Pengelola)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Nama Lengkap / Instansi</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 block w-full bg-slate-50 border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 border p-2.5 outline-none"
                    placeholder="Contoh: Budi Santoso atau Tim Admin"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Alamat Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 block w-full bg-slate-50 border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 border p-2.5 outline-none"
                placeholder={isRegister ? "nama@email.com" : "admin@grobogan.go.id"}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Kata Sandi</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 block w-full bg-slate-50 border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 border p-2.5 outline-none"
                placeholder="Minimal 6 karakter (contoh: admin123)"
                minLength={6}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Memproses...' : isRegister ? `Daftar sebagai ${role === 'admin' ? 'Admin' : 'Mitra'}` : 'Masuk'}
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            {isRegister ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'}
            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="ml-1.5 font-bold text-blue-600 hover:text-blue-700 focus:outline-none"
            >
              {isRegister ? 'Klik Masuk' : 'Daftar Akun Baru'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
