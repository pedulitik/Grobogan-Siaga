'use client';

import React, { useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Business, Category } from '@/lib/types';
import { Plus, Trash2, MapPin, CheckCircle, Clock } from 'lucide-react';
import { getLocalAuthUser } from '@/lib/authHelper';

export default function MitraDashboard() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [userUid, setUserUid] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Bengkel');
  const [mapsUrl, setMapsUrl] = useState('');
  const [latitude, setLatitude] = useState('-7.0886');
  const [longitude, setLongitude] = useState('110.9161');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [operatingHours, setOperatingHours] = useState('');

  const handleMapsUrlChange = (url: string) => {
    setMapsUrl(url);
    // Parse Google Maps URL for lat, lng
    const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
      setLatitude(atMatch[1]);
      setLongitude(atMatch[2]);
      return;
    }
    const qMatch = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (qMatch) {
      setLatitude(qMatch[1]);
      setLongitude(qMatch[2]);
      return;
    }
    const coordsMatch = url.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (coordsMatch) {
      setLatitude(coordsMatch[1]);
      setLongitude(coordsMatch[2]);
    }
  };

  const fetchBusinesses = async (uid: string) => {
    setLoading(true);
    try {
      const q = query(collection(db, 'businesses'), where('ownerId', '==', uid));
      const snapshot = await getDocs(q);
      const data: Business[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Business));
      setBusinesses(data);
    } catch (e) {
      console.warn('Error fetching businesses for mitra:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const localUser = getLocalAuthUser();
    let isMounted = true;

    if (localUser) {
      queueMicrotask(() => {
        setUserUid(localUser.uid);
        fetchBusinesses(localUser.uid);
      });
    }

    const loadData = async () => {
      onAuthStateChanged(auth, async (user) => {
        if (user && isMounted) {
          setUserUid(user.uid);
          fetchBusinesses(user.uid);
        } else if (!user && isMounted && !localUser) {
          window.location.href = '/login';
        }
      });
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleAddBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) return;

    try {
      const newBusiness = {
        name,
        category,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        phone,
        whatsapp,
        websiteUrl,
        operatingHours,
        ownerId: userUid,
        status: 'pending', // Requires admin approval
        createdAt: Date.now()
      };

      await addDoc(collection(db, 'businesses'), newBusiness);
      setShowForm(false);
      // Reset form
      setName(''); setCategory('Bengkel'); setMapsUrl(''); setLatitude('-7.0886'); setLongitude('110.9161');
      setPhone(''); setWhatsapp(''); setWebsiteUrl(''); setOperatingHours('');
      
      fetchBusinesses(userUid);
    } catch (error) {
      console.error("Error adding business: ", error);
      alert('Gagal menambahkan fasilitas.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Yakin ingin menghapus fasilitas ini?')) {
      await deleteDoc(doc(db, 'businesses', id));
      if (userUid) fetchBusinesses(userUid);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'approved') return 'bg-green-100 text-green-700';
    if (status === 'rejected') return 'bg-red-100 text-red-700';
    return 'bg-yellow-100 text-yellow-700';
  };

  const getStatusText = (status: string) => {
    if (status === 'approved') return 'Disetujui';
    if (status === 'rejected') return 'Ditolak';
    return 'Menunggu Persetujuan';
  };

  const categories: Category[] = ['Bengkel', 'Tambal Ban', 'Warung Makan', 'Restoran', 'Klinik', 'Puskesmas', 'Rumah Sakit'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Mitra</h1>
          <p className="text-sm text-gray-500">Kelola fasilitas darurat atau kesehatan Anda.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none"
        >
          {showForm ? 'Batal' : <><Plus className="h-4 w-4 mr-2" /> Tambah Fasilitas</>}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-8">
          <h2 className="text-lg font-bold mb-4">Informasi Fasilitas Baru</h2>
          <form onSubmit={handleAddBusiness} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nama Fasilitas</label>
              <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500" placeholder="Misal: Bengkel Maju Jaya" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
              <select required value={category} onChange={e => setCategory(e.target.value as Category)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500">
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">URL Google Maps (Bagikan / Salin Tautan Google Maps)</label>
              <input 
                type="text" 
                required 
                value={mapsUrl} 
                onChange={e => handleMapsUrlChange(e.target.value)} 
                className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                placeholder="Tempel tautan Google Maps di sini (contoh: https://maps.app.goo.gl/... atau koordinat)" 
              />
              <p className="text-xs text-slate-500 mt-1">
                Koordinat terdeteksi otomatis: <span className="font-bold text-slate-700">{latitude}, {longitude}</span>
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Telepon</label>
              <input type="text" required value={phone} onChange={e => setPhone(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500" placeholder="081234567890" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp (opsional)</label>
              <input type="text" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500" placeholder="081234567890" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL Website (opsional)</label>
              <input type="url" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500" placeholder="https://..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jam Operasional</label>
              <input type="text" required value={operatingHours} onChange={e => setOperatingHours(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500" placeholder="08:00 - 17:00" />
            </div>
            <div className="md:col-span-2 flex justify-end mt-4">
              <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Simpan Fasilitas</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">Memuat data...</div>
      ) : businesses.length === 0 ? (
        <div className="text-center bg-white p-12 rounded-2xl border border-dashed border-gray-300">
          <MapPin className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Belum ada fasilitas</h3>
          <p className="text-gray-500">Anda belum mendaftarkan fasilitas apapun. Klik tombol di atas untuk menambah.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map(b => (
            <div key={b.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col relative overflow-hidden group">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{b.name}</h3>
                  <span className="text-xs font-semibold px-2 py-1 bg-gray-100 text-gray-600 rounded-md">
                    {b.category}
                  </span>
                </div>
                <button onClick={() => handleDelete(b.id)} className="text-red-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 space-y-3 mb-6">
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400 shrink-0" />
                  <span className="truncate">{b.latitude}, {b.longitude}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Clock className="w-4 h-4 mr-2 text-gray-400 shrink-0" />
                  {b.operatingHours}
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(b.status)}`}>
                  {getStatusText(b.status)}
                </span>
                {b.status === 'approved' && <CheckCircle className="w-5 h-5 text-green-500" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
