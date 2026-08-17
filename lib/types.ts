export type Category = 
  | 'Bengkel'
  | 'Tambal Ban'
  | 'Warung Makan'
  | 'Restoran'
  | 'Klinik'
  | 'Puskesmas'
  | 'Rumah Sakit'
  | 'Apotek'
  | 'SPBU'
  | 'Kantor Polisi'
  | 'Pemadam Kebakaran'
  | 'Bank / ATM';

export interface Business {
  id: string;
  name: string;
  category: Category;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string;
  websiteUrl: string;
  operatingHours: string;
  ownerId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

export interface EmergencyReport {
  id: string;
  title: string;
  category: 'Kecelakaan' | 'Bencana Alam' | 'Kebakaran' | 'Medis Darurat' | 'Kriminalitas' | 'Lainnya';
  description: string;
  locationName: string;
  latitude: number;
  longitude: number;
  reporterName: string;
  phone: string;
  status: 'Menunggu Penanganan' | 'Sedang Ditangani' | 'Selesai';
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'mitra';
  createdAt: number;
}

