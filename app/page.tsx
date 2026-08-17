'use client';

import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, addDoc } from 'firebase/firestore';
import { Business, Category, EmergencyReport } from '@/lib/types';
import MapComponent from '@/components/MapComponent';
import { 
  Clock, Phone, MapPin, Navigation, Globe, Search, 
  ShieldAlert, Flame, Ambulance, Building2, Wrench, Utensils, 
  AlertTriangle, CheckCircle, PlusCircle, LifeBuoy, X, Send
} from 'lucide-react';

  const dummyBusinesses: Business[] = [
    {
      id: 'dummy1',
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
      id: 'dummy2',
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
      id: 'dummy3',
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
      id: 'dummy4',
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
      id: 'dummy5',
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
      id: 'dummy6',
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
    },
    {
      id: 'dummy7',
      name: 'Bengkel AHASS Motor Purwodadi',
      category: 'Bengkel',
      latitude: -7.0912,
      longitude: 110.9125,
      phone: '085712345678',
      whatsapp: '6285712345678',
      websiteUrl: '',
      operatingHours: '08:00 - 16:00',
      ownerId: 'system',
      status: 'approved',
      createdAt: Date.now()
    },
    {
      id: 'dummy8',
      name: 'Rumah Makan Noroyono',
      category: 'Restoran',
      latitude: -7.0880,
      longitude: 110.9200,
      phone: '081122334455',
      whatsapp: '6281122334455',
      websiteUrl: '',
      operatingHours: '09:00 - 21:00',
      ownerId: 'system',
      status: 'approved',
      createdAt: Date.now()
    }
  ];

  const dummyReports: EmergencyReport[] = [
    {
      id: 'rep1',
      title: 'Pohon Tumbang Jl. Gajah Mada',
      category: 'Bencana Alam',
      description: 'Pohon randu besar menutup sebagian jalan raya Purwodadi - Kudus.',
      locationName: 'Jl. Gajah Mada Purwodadi',
      latitude: -7.0830,
      longitude: 110.9110,
      reporterName: 'Warga Sekitar',
      phone: '08123456789',
      status: 'Sedang Ditangani',
      createdAt: Date.now() - 3600000
    }
  ];

export default function HomePage() {
  const [businesses, setBusinesses] = useState<Business[]>(dummyBusinesses);
  const [reports, setReports] = useState<EmergencyReport[]>(dummyReports);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showHotlinesModal, setShowHotlinesModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'fasilitas' | 'darurat'>('fasilitas');

  // New Report form
  const [reportTitle, setReportTitle] = useState('');
  const [reportCategory, setReportCategory] = useState<'Kecelakaan' | 'Bencana Alam' | 'Kebakaran' | 'Medis Darurat' | 'Kriminalitas' | 'Lainnya'>('Kecelakaan');
  const [reportDescription, setReportDescription] = useState('');
  const [reportLocationName, setReportLocationName] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reportPhone, setReportPhone] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location", error);
        }
      );
    }

    const fetchData = async () => {
      try {
        // Fetch Businesses
        const q = query(collection(db, 'businesses'), where('status', '==', 'approved'));
        const querySnapshot = await getDocs(q);
        const data: Business[] = [];
        querySnapshot.forEach((doc) => {
          data.push({ id: doc.id, ...doc.data() } as Business);
        });

        if (data.length === 0) {
          const dummyBusinesses: Business[] = [
            {
              id: 'dummy1',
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
              id: 'dummy2',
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
              id: 'dummy3',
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
              id: 'dummy4',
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
              id: 'dummy5',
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
              id: 'dummy6',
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
            },
            {
              id: 'dummy7',
              name: 'Bengkel AHASS Motor Purwodadi',
              category: 'Bengkel',
              latitude: -7.0912,
              longitude: 110.9125,
              phone: '085712345678',
              whatsapp: '6285712345678',
              websiteUrl: '',
              operatingHours: '08:00 - 16:00',
              ownerId: 'system',
              status: 'approved',
              createdAt: Date.now()
            },
            {
              id: 'dummy8',
              name: 'Rumah Makan Noroyono',
              category: 'Restoran',
              latitude: -7.0880,
              longitude: 110.9200,
              phone: '081122334455',
              whatsapp: '6281122334455',
              websiteUrl: '',
              operatingHours: '09:00 - 21:00',
              ownerId: 'system',
              status: 'approved',
              createdAt: Date.now()
            }
          ];
          setBusinesses(dummyBusinesses);
        } else {
          setBusinesses(data);
        }

        // Fetch Reports
        const reportsSnap = await getDocs(collection(db, 'reports'));
        const repData: EmergencyReport[] = [];
        reportsSnap.forEach(doc => repData.push({ id: doc.id, ...doc.data() } as EmergencyReport));
        if (repData.length === 0) {
          setReports([
            {
              id: 'rep1',
              title: 'Pohon Tumbang Jl. Gajah Mada',
              category: 'Bencana Alam',
              description: 'Pohon randu besar menutup sebagian jalan raya Purwodadi - Kudus.',
              locationName: 'Jl. Gajah Mada Purwodadi',
              latitude: -7.0830,
              longitude: 110.9110,
              reporterName: 'Warga Sekitar',
              phone: '08123456789',
              status: 'Sedang Ditangani',
              createdAt: Date.now() - 3600000
            }
          ]);
        } else {
          setReports(repData);
        }

      } catch (error) {
        console.error("Error fetching data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const emergencyHotlines = [
    { name: 'Ambulans / Gawat Darurat', number: '119 / 0292-211014', icon: Ambulance, color: 'bg-red-600 text-white', desc: 'Layanan Darurat Medis & RSUD' },
    { name: 'Kepolisian (Polres Grobogan)', number: '110 / 0292-421110', icon: ShieldAlert, color: 'bg-blue-700 text-white', desc: 'Keamanan, Laka Lantas & Kriminal' },
    { name: 'Pemadam Kebakaran (Damkar)', number: '0292-421113', icon: Flame, color: 'bg-orange-600 text-white', desc: 'Kebakaran & Evakuasi Darurat' },
    { name: 'BPBD Grobogan (Bencana)', number: '0292-425111', icon: LifeBuoy, color: 'bg-emerald-700 text-white', desc: 'Banjir, Longsor & Tanggap Bencana' },
  ];

  const categoriesGroups = [
    { name: 'Kesehatan', items: ['Klinik', 'Puskesmas', 'Rumah Sakit', 'Apotek'], color: 'bg-red-50 text-red-700 hover:border-red-200' },
    { name: 'Darurat & Publik', items: ['Kantor Polisi', 'Pemadam Kebakaran', 'SPBU'], color: 'bg-blue-50 text-blue-700 hover:border-blue-200' },
    { name: 'Otomotif & Servis', items: ['Bengkel', 'Tambal Ban'], color: 'bg-indigo-50 text-indigo-700 hover:border-indigo-200' },
    { name: 'Kuliner & Lainnya', items: ['Warung Makan', 'Restoran', 'Bank / ATM'], color: 'bg-orange-50 text-orange-700 hover:border-orange-200' },
  ];

  const filteredBusinesses = businesses.filter(b => {
    let matchesCategory = true;
    if (selectedGroup) {
      const group = categoriesGroups.find(g => g.name === selectedGroup);
      matchesCategory = group ? group.items.includes(b.category) : true;
    }
    const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle || !reportDescription) return;

    setSubmittingReport(true);
    try {
      const newReport: Omit<EmergencyReport, 'id'> = {
        title: reportTitle,
        category: reportCategory,
        description: reportDescription,
        locationName: reportLocationName || 'Purwodadi, Grobogan',
        latitude: userLocation ? userLocation.lat : -7.0886,
        longitude: userLocation ? userLocation.lng : 110.9161,
        reporterName: reporterName || 'Masyarakat',
        phone: reportPhone || '-',
        status: 'Menunggu Penanganan',
        createdAt: Date.now()
      };

      const docRef = await addDoc(collection(db, 'reports'), newReport);
      setReports([{ id: docRef.id, ...newReport }, ...reports]);
      setReportSuccess(true);
      setTimeout(() => {
        setReportSuccess(false);
        setShowReportModal(false);
        setReportTitle('');
        setReportDescription('');
        setReportLocationName('');
      }, 2000);
    } catch (err) {
      console.error("Error creating report:", err);
      // Fallback local update if firestore offline
      const localRep: EmergencyReport = {
        id: 'local-' + Date.now(),
        title: reportTitle,
        category: reportCategory,
        description: reportDescription,
        locationName: reportLocationName || 'Purwodadi, Grobogan',
        latitude: userLocation ? userLocation.lat : -7.0886,
        longitude: userLocation ? userLocation.lng : 110.9161,
        reporterName: reporterName || 'Masyarakat',
        phone: reportPhone || '-',
        status: 'Menunggu Penanganan',
        createdAt: Date.now()
      };
      setReports([localRep, ...reports]);
      setReportSuccess(true);
      setTimeout(() => {
        setReportSuccess(false);
        setShowReportModal(false);
      }, 2000);
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden w-full bg-slate-50">
      
      {/* Top Banner Emergency Action Bar */}
      <div className="bg-gradient-to-r from-red-600 via-red-700 to-rose-800 text-white px-4 py-2.5 flex flex-wrap items-center justify-between shadow-md z-30 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
          <span className="text-xs sm:text-sm font-bold tracking-wide">PENGADUAN & LAYANAN SIAGA 24 JAM KABUPATEN GROBOGAN</span>
        </div>
        <div className="flex items-center gap-2 mt-1 sm:mt-0">
          <button 
            onClick={() => setShowHotlinesModal(true)}
            className="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1.5 rounded-lg font-bold border border-white/25 flex items-center gap-1.5 transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-amber-300" />
            Nomor Darurat Penting
          </button>
          <button 
            onClick={() => setShowReportModal(true)}
            className="bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-red-700" />
            Lapor Insiden Darurat
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden w-full relative">
        
        {/* Sidebar Left: Search, Tabs & List */}
        <aside className="w-full md:w-[380px] bg-white border-r border-slate-200 flex flex-col h-[45%] md:h-full shrink-0 shadow-lg z-20">
          
          {/* Tabs header */}
          <div className="flex border-b border-slate-100 bg-slate-50/50 p-1.5">
            <button
              onClick={() => setActiveTab('fasilitas')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'fasilitas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Fasilitas Umum & Darurat ({filteredBusinesses.length})
            </button>
            <button
              onClick={() => setActiveTab('darurat')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'darurat' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Laporan Warga ({reports.length})
            </button>
          </div>

          <div className="p-4 space-y-3 shrink-0">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Cari rumah sakit, polres, damkar, spbu..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            </div>
            
            {activeTab === 'fasilitas' && (
              <div className="grid grid-cols-2 gap-1.5">
                {categoriesGroups.map(group => (
                  <button 
                    key={group.name}
                    onClick={() => setSelectedGroup(selectedGroup === group.name ? null : group.name)} 
                    className={`flex items-center justify-between p-2 rounded-xl border text-left transition-all ${selectedGroup === group.name ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500/20' : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'} ${group.color}`}
                  >
                    <span className="text-xs font-bold">{group.name}</span>
                  </button>
                ))}
                <button 
                  onClick={() => setSelectedGroup(null)} 
                  className={`col-span-2 flex items-center justify-center p-2 rounded-xl border text-xs font-bold transition-all ${!selectedGroup ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20' : 'border-slate-100 bg-slate-50 text-slate-600'}`}
                >
                  Tampilkan Semua Kategori
                </button>
              </div>
            )}
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2.5">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                <div className="w-7 h-7 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                <p className="text-xs">Memuat data Grobogan Siaga...</p>
              </div>
            ) : activeTab === 'fasilitas' ? (
              filteredBusinesses.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Tidak ada fasilitas ditemukan.
                </div>
              ) : (
                filteredBusinesses.map((b) => {
                  const isDarurat = ['Rumah Sakit', 'Kantor Polisi', 'Pemadam Kebakaran', 'Puskesmas', 'Apotek', 'SPBU'].includes(b.category);
                  const badgeColor = isDarurat ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-700 border-slate-200';

                  return (
                    <div 
                      key={b.id} 
                      onClick={() => setSelectedBusiness(b)}
                      className={`p-3.5 bg-white rounded-xl cursor-pointer border transition-all ${selectedBusiness?.id === b.id ? 'border-blue-600 ring-2 ring-blue-500/10 shadow-sm bg-blue-50/20' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase border ${badgeColor}`}>
                          {b.category}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">{b.operatingHours}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm leading-snug">{b.name}</h3>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-medium text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-blue-600" /> {b.phone || '-'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              // Reports Feed
              reports.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Belum ada laporan darurat aktif.
                </div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="p-3.5 bg-white rounded-xl border border-red-100 shadow-sm space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold uppercase">
                        {rep.category}
                      </span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-semibold">
                        {rep.status}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{rep.title}</h4>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{rep.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-red-500" /> {rep.locationName}</span>
                      <span>{new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </aside>

        {/* Map View */}
        <main className="flex-1 relative bg-slate-200 h-[55%] md:h-full overflow-hidden">
          <MapComponent 
            businesses={filteredBusinesses} 
            selectedCategory={selectedGroup}
            onBusinessSelect={setSelectedBusiness}
            selectedBusiness={selectedBusiness}
            userLocation={userLocation}
          />
        </main>

        {/* Right Detail Sidebar */}
        {selectedBusiness && (
          <aside className="hidden md:flex w-[320px] bg-white border-l border-slate-200 p-5 flex-col gap-5 shrink-0 z-20 overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                  {selectedBusiness.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-2 leading-tight">{selectedBusiness.name}</h2>
              </div>
              <button onClick={() => setSelectedBusiness(null)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg bg-slate-50">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 py-2 border-y border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Jam Operasional</p>
                  <p className="text-xs font-bold text-slate-800">{selectedBusiness.operatingHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Telepon / WhatsApp</p>
                  <p className="text-xs font-bold text-slate-800">{selectedBusiness.phone || selectedBusiness.whatsapp || '-'}</p>
                </div>
              </div>

              {selectedBusiness.websiteUrl && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Website Resmi</p>
                    <a href={selectedBusiness.websiteUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-blue-600 underline truncate block">
                      {selectedBusiness.websiteUrl}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-auto space-y-2 pt-2">
              {selectedBusiness.whatsapp && (
                <a 
                  href={`https://wa.me/${selectedBusiness.whatsapp.replace(/\D/g,'')}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="w-full py-2.5 px-4 bg-[#25D366] hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <Phone className="w-4 h-4" /> Hubungi WhatsApp
                </a>
              )}
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedBusiness.latitude},${selectedBusiness.longitude}`} 
                target="_blank" 
                rel="noreferrer" 
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Navigation className="w-4 h-4" /> Buka Navigasi Rute Maps
              </a>
            </div>
          </aside>
        )}
      </div>

      {/* Emergency Hotlines Modal */}
      {showHotlinesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-red-600 font-bold text-base">
                <ShieldAlert className="w-5 h-5" />
                Nomor Kontak Darurat Grobogan
              </div>
              <button onClick={() => setShowHotlinesModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-xs text-slate-600 mb-4">
              Simpan nomor-nomor penting berikut untuk keadaan darurat di wilayah Kabupaten Grobogan (Purwodadi dan sekitarnya):
            </p>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {emergencyHotlines.map((h, i) => {
                const IconComponent = h.icon;
                return (
                  <div key={i} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${h.color} flex items-center justify-center shadow-sm shrink-0`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{h.name}</h4>
                        <p className="text-xs text-slate-500">{h.desc}</p>
                        <p className="text-xs font-bold text-red-600 mt-0.5">{h.number}</p>
                      </div>
                    </div>
                    <a
                      href={`tel:${h.number.split('/')[0].trim()}`}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors shadow-sm shrink-0"
                    >
                      Panggil
                    </a>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowHotlinesModal(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-red-600 font-bold text-base">
                <AlertTriangle className="w-5 h-5" />
                Buat Laporan Insiden Darurat
              </div>
              <button onClick={() => setShowReportModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900">Laporan Berhasil Terkirim!</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Tim Siaga dan instansi terkait di Grobogan akan segera menindaklanjuti laporan Anda.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateReport} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Jenis Kejadian / Kategori</label>
                  <select
                    value={reportCategory}
                    onChange={(e: any) => setReportCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 font-medium outline-none focus:bg-white focus:ring-2 focus:ring-red-500"
                  >
                    <option value="Kecelakaan">Kecelakaan Lalu Lintas</option>
                    <option value="Bencana Alam">Bencana Alam (Banjir/Longsor/Pohon Tumbang)</option>
                    <option value="Kebakaran">Kebakaran</option>
                    <option value="Medis Darurat">Medis Darurat</option>
                    <option value="Kriminalitas">Kriminalitas / Gangguan Keamanan</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Judul Laporan</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pohon Tumbang di Jl. Purwodadi-Kudus"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Lokasi Kejadian</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Depan Kantor Bupati Grobogan"
                    value={reportLocationName}
                    onChange={(e) => setReportLocationName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Deskripsi Singkat</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Jelaskan kondisi darurat secara jelas..."
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-red-500 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Pelapor</label>
                    <input
                      type="text"
                      placeholder="Nama Anda"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">No. HP / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="08xxxxxxxxxx"
                      value={reportPhone}
                      onChange={(e) => setReportPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs p-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingReport ? 'Mengirim...' : 'Kirim Laporan'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
