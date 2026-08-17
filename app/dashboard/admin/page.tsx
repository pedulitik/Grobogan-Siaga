'use client';

import React, { useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { collection, query, getDocs, updateDoc, doc, deleteDoc, addDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Business, Category } from '@/lib/types';
import { Check, X, Trash2, MapPin, Search, Plus, Edit } from 'lucide-react';
import { getLocalAuthUser } from '@/lib/authHelper';

const categories: Category[] = [
  'Bengkel',
  'Tambal Ban',
  'Warung Makan',
  'Restoran',
  'Klinik',
  'Puskesmas',
  'Rumah Sakit',
  'Apotek',
  'SPBU',
  'Kantor Polisi',
  'Pemadam Kebakaran',
  'Bank / ATM'
];

const defaultDummyBusinesses: Omit<Business, 'id'>[] = [
  {
    name: 'RSUD dr. R. Soedjati Purwodadi',
    category: 'Rumah Sakit',
    latitude: -7.0858,
    longitude: 110.9168,
    phone: '0292-211014',
    whatsapp: '628112720114',
    websiteUrl: 'https://rsudsoedjati.grobogan.go.id',
    operatingHours: '24 Jam (IGD & Ponek)',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  },
  {
    name: 'Polres Grobogan (Kepolisian)',
    category: 'Kantor Polisi',
    latitude: -7.0905,
    longitude: 110.9140,
    phone: '0292-421110',
    whatsapp: '628112850110',
    websiteUrl: 'https://polresgrobogan.com',
    operatingHours: '24 Jam',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  },
  {
    name: 'Pemadam Kebakaran (Damkar) Grobogan',
    category: 'Pemadam Kebakaran',
    latitude: -7.0870,
    longitude: 110.9180,
    phone: '0292-421113',
    whatsapp: '628112899113',
    websiteUrl: '',
    operatingHours: '24 Jam Siaga',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  },
  {
    name: 'Klinik Pratama Panti Rahayu',
    category: 'Klinik',
    latitude: -7.0820,
    longitude: 110.9150,
    phone: '0292-212345',
    whatsapp: '6285712345678',
    websiteUrl: '',
    operatingHours: '07:00 - 20:00',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  },
  {
    name: 'Apotek Kimia Farma Purwodadi',
    category: 'Apotek',
    latitude: -7.0890,
    longitude: 110.9130,
    phone: '0292-422111',
    whatsapp: '6281233445566',
    websiteUrl: '',
    operatingHours: '08:00 - 22:00',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  },
  {
    name: 'SPBU Pertamina 44.581.01 Purwodadi',
    category: 'SPBU',
    latitude: -7.0950,
    longitude: 110.9100,
    phone: '0292-421222',
    whatsapp: '',
    websiteUrl: '',
    operatingHours: '24 Jam',
    ownerId: 'system',
    status: 'approved',
    createdAt: Date.now()
  }
];

export default function AdminDashboard() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State for Add/Edit
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Bengkel');
  const [mapsUrl, setMapsUrl] = useState('');
  const [latitude, setLatitude] = useState('-7.0886');
  const [longitude, setLongitude] = useState('110.9161');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>('approved');

  const handleMapsUrlChange = (url: string) => {
    setMapsUrl(url);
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

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'businesses'));
      const snapshot = await getDocs(q);
      const data: Business[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Business));

      if (data.length === 0) {
        for (const item of defaultDummyBusinesses) {
          const docRef = await addDoc(collection(db, 'businesses'), item);
          data.push({ id: docRef.id, ...item });
        }
      }

      data.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return b.createdAt - a.createdAt;
      });
      setBusinesses(data);
    } catch (e) {
      console.error(e);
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

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setCategory('Bengkel');
    setMapsUrl('');
    setLatitude('-7.0886');
    setLongitude('110.9161');
    setPhone('');
    setWhatsapp('');
    setWebsiteUrl('');
    setOperatingHours('08:00 - 17:00');
    setStatus('approved');
    setShowModal(true);
  };

  const openEditModal = (b: Business) => {
    setEditingId(b.id);
    setName(b.name);
    setCategory(b.category);
    setMapsUrl(`https://www.google.com/maps?q=${b.latitude},${b.longitude}`);
    setLatitude(b.latitude.toString());
    setLongitude(b.longitude.toString());
    setPhone(b.phone || '');
    setWhatsapp(b.whatsapp || '');
    setWebsiteUrl(b.websiteUrl || '');
    setOperatingHours(b.operatingHours || '');
    setStatus(b.status);
    setShowModal(true);
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        category,
        latitude: parseFloat(latitude) || -7.0886,
        longitude: parseFloat(longitude) || 110.9161,
        phone,
        whatsapp,
        websiteUrl,
        operatingHours,
        status,
        createdAt: Date.now(),
        ownerId: 'admin'
      };

      if (editingId) {
        await updateDoc(doc(db, 'businesses', editingId), payload);
        setBusinesses(prev => prev.map(b => b.id === editingId ? { ...b, ...payload } : b));
      } else {
        const docRef = await addDoc(collection(db, 'businesses'), payload);
        setBusinesses(prev => [{ id: docRef.id, ...payload }, ...prev]);
      }
      setShowModal(false);
    } catch (e) {
      console.error(e);
      alert('Gagal menyimpan fasilitas.');
    }
  };

  const updateStatus = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'businesses', id), { status: newStatus });
      setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
    } catch (e) {
      console.error(e);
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
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard & CRUD Fasilitas</h1>
          <p className="text-sm text-gray-500">Kelola, tambah, edit, setujui, dan hapus seluruh fasilitas darurat & umum.</p>
        </div>
        <div className="mt-4 md:mt-0 flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Cari fasilitas..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-64 pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            />
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
          </div>
          <button 
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium shadow transition"
          >
            <Plus className="w-4 h-4" /> Tambah Fasilitas
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Memuat data fasilitas...</div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fasilitas</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lokasi Koordinat</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi (CRUD)</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtered.map((b) => (
                  <tr key={b.id} className={b.status === 'pending' ? 'bg-yellow-50/30' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{b.name}</div>
                      <div className="text-xs text-gray-500">{b.phone || '-'} {b.operatingHours ? `• ${b.operatingHours}` : ''}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-800">
                        {b.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="w-4 h-4 mr-1 text-gray-400 shrink-0" />
                        <span>{b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        b.status === 'approved' ? 'bg-green-100 text-green-800' :
                        b.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {b.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex items-center justify-center space-x-1">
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
                        <button onClick={() => openEditModal(b)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-md" title="Edit">
                          <Edit className="w-5 h-5" />
                        </button>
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
                      Tidak ada data fasilitas ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 my-8">
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Fasilitas' : 'Tambah Fasilitas Baru'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSaveBusiness} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Fasilitas</label>
                <input 
                  type="text" 
                  required 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                  placeholder="Contoh: RSUD dr. R. Soedjati" 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select 
                    value={category} 
                    onChange={e => setCategory(e.target.value as Category)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status Publikasi</label>
                  <select 
                    value={status} 
                    onChange={e => setStatus(e.target.value as any)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="approved">Approved (Disetujui)</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL Google Maps (Bagikan / Salin Tautan)</label>
                <input 
                  type="text" 
                  value={mapsUrl} 
                  onChange={e => handleMapsUrlChange(e.target.value)} 
                  className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                  placeholder="Tempel tautan Google Maps di sini (contoh: https://maps.app.goo.gl/...)" 
                />
                <p className="text-xs text-slate-500 mt-1">
                  Koordinat terdeteksi: <span className="font-bold text-slate-700">{latitude}, {longitude}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telepon</label>
                  <input 
                    type="text" 
                    value={phone} 
                    onChange={e => setPhone(e.target.value)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                    placeholder="0292-XXXXXX" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp</label>
                  <input 
                    type="text" 
                    value={whatsapp} 
                    onChange={e => setWhatsapp(e.target.value)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                    placeholder="628xxxxxxxxxx" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jam Operasional</label>
                  <input 
                    type="text" 
                    value={operatingHours} 
                    onChange={e => setOperatingHours(e.target.value)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                    placeholder="24 Jam atau 08:00 - 17:00" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Website URL (Opsional)</label>
                  <input 
                    type="text" 
                    value={websiteUrl} 
                    onChange={e => setWebsiteUrl(e.target.value)} 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-sm" 
                    placeholder="https://..." 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
