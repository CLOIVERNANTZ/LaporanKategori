import React from 'react';
import Sidebar from '@/components/Sidebar';
import './globals.css'; // Sesuaikan dengan path CSS Anda

export const metadata = {
  title: 'DASHBOARD ANALISA',
  description: 'Dashboard Penjualan',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="flex bg-gray-50 min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-x-hidden">
          {children}
        </main>
      </body>
    </html>
  );
}