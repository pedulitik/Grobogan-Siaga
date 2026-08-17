'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/lib/types';
import { LogOut, MapPin, Menu, User, X } from 'lucide-react';
import { clearLocalAuthUser, getLocalAuthUser } from '@/lib/authHelper';

export default function Navbar() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      const localUser = getLocalAuthUser();
      if (localUser) {
        setUser(localUser);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const localUser = getLocalAuthUser();
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            const profile = userDoc.data() as UserProfile;
            setUser(profile);
          } else if (!localUser) {
            setUser(null);
          }
        } catch (e) {
          console.warn('Error fetching user profile:', e);
        }
      } else {
        if (!localUser) {
          setUser(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await clearLocalAuthUser();
    setUser(null);
    window.location.href = '/';
  };

  const navLinks = [
    { name: 'Peta', href: '/' },
  ];

  if (user?.role === 'admin') {
    navLinks.push({ name: 'Admin Dashboard', href: '/dashboard/admin' });
  } else if (user?.role === 'mitra') {
    navLinks.push({ name: 'Mitra Dashboard', href: '/dashboard/mitra' });
  }

  return (
    <nav className="flex items-center justify-between px-4 md:px-6 py-4 bg-[#0F172A] text-white h-[72px] shrink-0 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center font-bold text-xl text-white">G</div>
        <Link href="/" className="flex flex-col hover:opacity-80 transition-opacity">
          <span className="text-lg font-bold leading-tight">GROBOGAN SIAGA</span>
          <span className="text-xs text-slate-400 hidden sm:block">Aplikasi Pencarian Fasilitas Terdekat</span>
        </Link>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-4 md:gap-6">
        <div className="hidden md:flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-full">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-xs font-medium">Live: Grobogan</span>
        </div>

        {!loading && (
          <div className="flex items-center gap-4 md:gap-6">
            {user ? (
              <div className="flex items-center gap-4 md:gap-6">
                <div className="h-8 w-[1px] bg-slate-700"></div>
                <Link
                  href={user.role === 'admin' ? '/dashboard/admin' : '/dashboard/mitra'}
                  className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  {user.role === 'admin' ? 'Admin Dashboard' : 'Partner Dashboard'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md font-bold text-sm uppercase tracking-wider transition-colors shadow-lg shadow-red-900/20"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4 md:gap-6">
                <div className="h-8 w-[1px] bg-slate-700"></div>
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Masuk / Daftar
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile menu button */}
      <div className="flex items-center md:hidden gap-3">
        <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-full">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-xs font-medium">Live</span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-white focus:outline-none"
        >
          <span className="sr-only">Open main menu</span>
          {isOpen ? <X className="block h-6 w-6" /> : <Menu className="block h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="absolute top-[72px] left-0 w-full bg-[#0F172A] border-t border-slate-800 md:hidden z-50">
          <div className="px-4 pt-2 pb-4 space-y-1">
            {!loading && (
              <div className="pt-2">
                {user ? (
                  <div className="flex flex-col gap-3">
                    <span className="text-sm font-medium text-slate-400 px-2">Masuk sebagai {user.name}</span>
                    <Link
                      href={user.role === 'admin' ? '/dashboard/admin' : '/dashboard/mitra'}
                      className="block px-2 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-800"
                      onClick={() => setIsOpen(false)}
                    >
                      {user.role === 'admin' ? 'Admin Dashboard' : 'Partner Dashboard'}
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsOpen(false);
                      }}
                      className="w-full text-left px-2 py-2 rounded-md text-base font-medium text-red-400 hover:text-red-300 hover:bg-slate-800"
                    >
                      Keluar
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="block px-2 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-800"
                    onClick={() => setIsOpen(false)}
                  >
                    Masuk / Daftar
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
