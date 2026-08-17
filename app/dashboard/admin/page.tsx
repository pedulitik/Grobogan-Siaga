'use client';

import React, { useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { collection, query, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Business } from '@/lib/types';
import { Check, X, Trash2, MapPin, Search } from 'lucide-react';
import { getLocalAuthUser } from '@/lib/authHelper';

export default function AdminDashboard() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'businesses'));
      const snapshot = await getDocs(q);
      const data: Business[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Business));
      // Sort: pending first, then newly created
      data.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return b.createdAt - a.createdAt;
      });
      setBusinesses(data);
    } catch (e) {
      console.error(e);
      alert('Akses ditolak atau terjadi kesalahan.');
    }
    setLoading(false);
  };

  useEffect(() => {
    const localUser = getLocalAuthUser();
    let isMounted = true;

    const loadData = async () => {
      if (localUser && localUser.role === 'admin') {
        await fetchBusinesses();
        return;
      }

      onAuthStateChanged(auth, async (user) => {
        if (!user && !localUser) {
          window.location.href = '/login';
        } else if (isMounted) {
          fetchBusinesses();
        }
      });
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    if (confirm(`Yakin ingin ${status === 'approved' ? 'menyetujui' : 'menolak'} fasilitas ini?`)) {
      try {
        await updateDoc(doc(db, 'businesses', id), { status });
        setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status } : b));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Yakin ingin menghapus fasilitas ini secara permanen?')) {
      try {
        await deleteDoc(doc(db, 'businesses', id));
        setBusinesses(prev => prev.filter(b => b.id !== id));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const filtered = businesses.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    b.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 md:flex md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-500">Kelola persetujuan fasilitas darurat & kesehatan.</p>
        </div>
        <div className="mt-4 md:mt-0 relative">
          <input 
            type="text" 
            placeholder="Cari fasilitas..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full md:w-64 pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">Memuat data...</div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fasilitas</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lokasi</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtered.map((b) => (
                  <tr key={b.id} className={b.status === 'pending' ? 'bg-yellow-50/30' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{b.name}</div>
                      <div className="text-sm text-gray-500">{b.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                        {b.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                        {b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        b.status === 'approved' ? 'bg-green-100 text-green-800' :
                        b.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {b.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex items-center justify-center space-x-2">
                        {b.status === 'pending' && (
                          <>
                            <button onClick={() => updateStatus(b.id, 'approved')} className="text-green-600 hover:bg-green-50 p-1.5 rounded-md" title="Setujui">
                              <Check className="w-5 h-5" />
                            </button>
                            <button onClick={() => updateStatus(b.id, 'rejected')} className="text-red-600 hover:bg-red-50 p-1.5 rounded-md" title="Tolak">
                              <X className="w-5 h-5" />
                            </button>
                          </>
                        )}
                        <button onClick={() => handleDelete(b.id)} className="text-gray-400 hover:text-red-600 p-1.5 rounded-md" title="Hapus">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      Tidak ada data fasilitas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
