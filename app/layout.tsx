import type {Metadata} from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Grobogan Siaga',
  description: 'Aplikasi pencarian fasilitas darurat dan kesehatan di Grobogan.',
  openGraph: {
    title: 'Grobogan Siaga',
    description: 'Aplikasi pencarian fasilitas darurat dan kesehatan di Grobogan.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Grobogan Siaga',
    description: 'Aplikasi pencarian fasilitas darurat dan kesehatan di Grobogan.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="id" className="h-full m-0">
      <body suppressHydrationWarning className="bg-[#F1F5F9] font-sans text-slate-900 m-0 h-full flex flex-col overflow-hidden">
        <Providers>
          <Navbar />
          <div className="flex flex-1 overflow-hidden w-full relative">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
