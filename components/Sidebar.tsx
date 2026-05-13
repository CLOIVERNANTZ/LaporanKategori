"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  
  // State untuk membuka/menutup menu group
  const [openDataMenu, setOpenDataMenu] = useState(true);
  const [openLaporanMenu, setOpenLaporanMenu] = useState(true);

  // Fungsi pengecekan aktif
  const isActive = (path: string) => pathname === path ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-800 hover:text-white';

  return (
    <div className="w-64 bg-gray-900 min-h-screen p-4 flex flex-col fixed left-0 top-0 bottom-0 overflow-y-auto z-[999] border-r border-gray-800 shadow-2xl">
      <div className="mb-8 mt-4 text-center">
        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-yellow-400 tracking-tighter italic">DASHBOARD LAPORAN</h1>
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Data Analytics</p>
      </div>

      <nav className="flex-1 space-y-4">
        
        {/* GROUP 1: PUSAT DATA */}
        <div>
          <button onClick={() => setOpenDataMenu(!openDataMenu)} className="flex items-center justify-between w-full p-2 text-xs font-black text-gray-500 uppercase tracking-widest hover:text-white transition-colors">
            <span>🗄️ PUSAT DATA</span>
            <span>{openDataMenu ? '▼' : '▶'}</span>
          </button>
          
          {openDataMenu && (
            <div className="mt-2 space-y-1 pl-4 border-l-2 border-gray-700 ml-2">
              <Link href="/upload" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/upload')}`}>
                ☁️ Upload Excel
              </Link>
              <Link href="/uncategorized" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/uncategorized')}`}>
                🎯 Data Belum Terkategori
              </Link>
              <Link href="/master-data" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/master-data')}`}>
                ⚙️ Master Kategori
              </Link>
              <Link href="/data" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/data')}`}>
                🗂️ Data Transaksi
              </Link>
            </div>
          )}
        </div>

        {/* GROUP 2: LAPORAN */}
        <div>
          <button onClick={() => setOpenLaporanMenu(!openLaporanMenu)} className="flex items-center justify-between w-full p-2 text-xs font-black text-gray-500 uppercase tracking-widest hover:text-white transition-colors">
            <span>📊 LAPORAN</span>
            <span>{openLaporanMenu ? '▼' : '▶'}</span>
          </button>
          
          {openLaporanMenu && (
            <div className="mt-2 space-y-1 pl-4 border-l-2 border-gray-700 ml-2">
              <Link href="/dashboard" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard')}`}>
                📈 Laporan Sealant
              </Link>
              <Link href="/laporan-acp" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/laporan-acp')}`}>
                🏢 Laporan ACP
              </Link>
              <Link href="/laporan-others" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/laporan-others')}`}>
                📦 Laporan Others
              </Link>
            </div>
          )}
        </div>

        {/* MENU STANDALONE */}
        <div className="pt-2">
          <Link href="/top-customer" className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm transition-all ${isActive('/top-customer')}`}>
            🏆 Top Customer
          </Link>
        </div>

      </nav>
    </div>
  );
}