'use client';

import React from 'react';
import { Business } from '@/lib/types';
import { Navigation2 } from 'lucide-react';

interface LatLngLiteral {
  lat: number;
  lng: number;
}

interface MapComponentProps {
  businesses: Business[];
  selectedCategory: string | null;
  onBusinessSelect: (business: Business | null) => void;
  selectedBusiness: Business | null;
  userLocation: LatLngLiteral | null;
}

export default function MapComponent({ businesses, selectedCategory, onBusinessSelect, selectedBusiness, userLocation }: MapComponentProps) {
  // Default center in Grobogan, Central Java
  const defaultLat = -7.0886;
  const defaultLng = 110.9161;

  // Determine which coordinates to focus on
  const lat = selectedBusiness ? selectedBusiness.latitude : (userLocation ? userLocation.lat : defaultLat);
  const lng = selectedBusiness ? selectedBusiness.longitude : (userLocation ? userLocation.lng : defaultLng);
  const zoom = selectedBusiness ? 16 : 13;

  return (
    <div className="relative w-full h-full bg-slate-200">
      <iframe
        width="100%"
        height="100%"
        frameBorder="0"
        style={{ border: 0 }}
        src={`https://maps.google.com/maps?q=${lat},${lng}&hl=id&z=${zoom}&output=embed`}
        allowFullScreen
      />

      {/* Floating Action Button for exact Navigation to Google Maps App */}
      {selectedBusiness && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white px-6 py-3 rounded-full shadow-lg border border-slate-100 flex items-center space-x-3 z-10 animate-in slide-in-from-top-4">
          <div className="bg-blue-100 text-blue-600 p-2 rounded-full">
            <Navigation2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{selectedBusiness.name}</p>
            <a 
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedBusiness.latitude},${selectedBusiness.longitude}`} 
              target="_blank" 
              rel="noreferrer"
              className="text-xs text-blue-600 hover:underline font-medium"
            >
              Buka Navigasi Rute ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
