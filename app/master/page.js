"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function MasterDataPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [keyword, setKeyword] = useState('');
  const [categoryRaw, setCategoryRaw] = useState('');
  const [katInduk, setKatInduk] = useState('');
  
  // State Khusus ACP
  const [katAcp, setKatAcp] = useState('STD');
  const [sisi, setSisi] = useState('1 SISI');
  
  // State Khusus Sealant
  const [tipeSealant, setTipeSealant] = useState('-');

  useEffect(() => { fetchData(); }, []);

  // FITUR MAGIC: Auto-detect category_raw saat mengetik keyword
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (keyword.length > 3) detectCategory(keyword);
    }, 600); // Tunggu user selesai mengetik 0.6 detik
    return () => clearTimeout(delayDebounceFn);
  }, [keyword]);

  async function detectCategory(kw) {
    // Cari di database transaksi, kategori apa barang ini
    const { data: res } = await supabase.from('transaksi_penjualan')
      .select('category_raw')
      .ilike('nama_barang_raw', `%${kw}%`)
      .limit(1);
    
    if (res && res.length > 0 && res[0].category_raw) {
      setCategoryRaw(res[0].category_raw);
    }
  }

  async function fetchData() {
    setLoading(true);
    const { data: res } = await supabase.from('master_kategori').select('*');
    setData(res || []);
    setLoading(false);
  }

  async function handleSimpan(e) {
    e.preventDefault();
    if (!keyword) return alert("Nama Item (Keyword) wajib diisi!");
    if (!categoryRaw) return alert("Category Raw belum terdeteksi/diisi!");
    
    setLoading(true);
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Tentukan payload berdasarkan Category Raw
    const payload = {
      keyword_regex: escaped,
      category_raw: categoryRaw.toUpperCase(),
      kategori_induk: katInduk || categoryRaw.toUpperCase(),
      kategori_acp: categoryRaw.toUpperCase() === 'ACP' ? katAcp : '-',
      sisi: categoryRaw.toUpperCase() === 'ACP' ? sisi : '-',
      tipe_sealant: categoryRaw.toUpperCase() === 'SEALANT' ? tipeSealant : '-'
    };

    const { error } = await supabase.from('master_kategori').insert(payload);

    if (error) alert("Gagal menyimpan: " + error.message);
    else {
      alert("Berhasil ditambahkan!");
      resetForm();
      fetchData();
    }
    setLoading(false);
  }

  function resetForm() {
    setKeyword('');
    setCategoryRaw('');
    setKatInduk('');
    setKatAcp('STD');
    setSisi('1 SISI');
    setTipeSealant('-');
  }

  async function handleHapus(id) {
    if (!confirm("Yakin ingin menghapus master data ini?")) return;
    setLoading(true);
    await supabase.from('master_kategori').delete().eq('id', id);
    fetchData();
  }

  // LOGIKA PENGELOMPOKAN DATA (GROUPING A-Z)
  const groupedData = data.reduce((acc, item) => {
    const cat = item.category_raw || 'UNCATEGORIZED RAW';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});
  
  const sortedCategories = Object.keys(groupedData).sort((a,b) => a.localeCompare(b));

  // KONDISI FORM (Untuk merender form dinamis)
  const isACP = categoryRaw.toUpperCase() === 'ACP';
  const isSealant = categoryRaw.toUpperCase() === 'SEALANT';

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-black mb-6 text-gray-800">⚙️ MASTER DATA KATEGORI</h1>

      {/* FORM DINAMIS */}
      <form onSubmit={handleSimpan} className="bg-white p-6 rounded-2xl shadow-md border mb-8">
        <div className="flex flex-wrap gap-4 items-end mb-4">
          <div className="flex-1 min-w-[250px]">
            <label className="block text-xs font-black text-blue-800 mb-1">1. NAMA ITEM (Ketik untuk auto-detect)</label>
            <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Contoh: DORNING A..." className="w-full border-2 border-blue-200 p-2.5 rounded-lg focus:outline-none focus:border-blue-500 font-mono text-sm" />
          </div>
          <div className="w-48">
            <label className="block text-xs font-bold text-gray-500 mb-1">2. CATEGORY RAW</label>
            <input type="text" value={categoryRaw} onChange={(e) => setCategoryRaw(e.target.value.toUpperCase())} placeholder="Otomatis / Manual" className="w-full border p-2.5 rounded-lg bg-gray-50 font-bold text-gray-700" />
          </div>
          
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-gray-500 mb-1">3. KATEGORI INDUK / MASTER</label>
            <input type="text" value={katInduk} onChange={(e) => setKatInduk(e.target.value.toUpperCase())} placeholder="Contoh: DORNING A" className="w-full border p-2.5 rounded-lg" />
          </div>
        </div>

        {/* --- FORM KHUSUS ACP --- */}
        {isACP && (
          <div className="flex gap-4 items-end p-4 bg-yellow-50 rounded-xl border border-yellow-200 mb-4 animate-fade-in">
            <div className="w-1/2">
              <label className="block text-xs font-black text-yellow-800 mb-1">JENIS ACP (GRADE)</label>
              <select value={katAcp} onChange={(e) => setKatAcp(e.target.value)} className="w-full border-2 border-yellow-300 p-2.5 rounded-lg bg-white">
                <option value="STD">STD (Standard)</option>
                <option value="ECO">ECO (Economy)</option>
                <option value="PLUS">PLUS (Premium)</option>
              </select>
            </div>
            <div className="w-1/2">
              <label className="block text-xs font-black text-yellow-800 mb-1">SISI ACP</label>
              <select value={sisi} onChange={(e) => setSisi(e.target.value)} className="w-full border-2 border-yellow-300 p-2.5 rounded-lg bg-white">
                <option value="1 SISI">1 SISI</option>
                <option value="2 SISI">2 SISI</option>
              </select>
            </div>
          </div>
        )}

        {/* --- FORM KHUSUS SEALANT --- */}
        {isSealant && (
          <div className="flex gap-4 items-end p-4 bg-blue-50 rounded-xl border border-blue-200 mb-4 animate-fade-in">
            <div className="w-full">
              <label className="block text-xs font-black text-blue-800 mb-1">TIPE SEALANT</label>
              <input type="text" value={tipeSealant} onChange={(e) => setTipeSealant(e.target.value.toUpperCase())} placeholder="Contoh: ACETIC / NEUTRAL" className="w-full border-2 border-blue-300 p-2.5 rounded-lg bg-white" />
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-black shadow-lg hover:bg-blue-700 hover:scale-[1.01] transition-all">
          {loading ? '⏳ MENYIMPAN MASTER DATA...' : '💾 SIMPAN MASTER DATA'}
        </button>
      </form>

      {/* RENDER DATA GROUP BY CATEGORY RAW (A-Z) */}
      <div className="space-y-8">
        {sortedCategories.map(category => (
          <div key={category} className="bg-white rounded-xl shadow-md border overflow-hidden">
            {/* Header Grup */}
            <div className="bg-gray-800 p-4 text-white">
              <h2 className="text-lg font-black tracking-widest uppercase">📁 KATEGORI RAW: <span className="text-yellow-400">{category}</span></h2>
            </div>
            
            {/* Tabel Data per Grup */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-3 border-r w-12 text-center">ID</th>
                    <th className="p-3 border-r w-1/3">NAMA ITEM (KEYWORD)</th>
                    <th className="p-3 border-r">KATEGORI INDUK</th>
                    {category === 'ACP' && (
                      <>
                        <th className="p-3 border-r text-center bg-yellow-100 text-yellow-900">GRADE</th>
                        <th className="p-3 border-r text-center bg-yellow-100 text-yellow-900">SISI</th>
                      </>
                    )}
                    {category === 'SEALANT' && (
                      <th className="p-3 border-r text-center bg-blue-100 text-blue-900">TIPE SEALANT</th>
                    )}
                    <th className="p-3 text-center w-24">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {groupedData[category].map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50">
                      <td className="p-3 text-center font-bold text-gray-400">{item.id}</td>
                      <td className="p-3 font-mono font-bold text-blue-700">{item.keyword_regex.replace(/\\/g, '')}</td>
                      <td className="p-3 font-bold">{item.kategori_induk}</td>
                      
                      {category === 'ACP' && (
                        <>
                          <td className="p-3 text-center font-black text-yellow-700">{item.kategori_acp}</td>
                          <td className="p-3 text-center font-bold text-green-700">{item.sisi}</td>
                        </>
                      )}
                      
                      {category === 'SEALANT' && (
                        <td className="p-3 text-center font-black text-blue-700">{item.tipe_sealant}</td>
                      )}
                      
                      <td className="p-3 text-center">
                        <button onClick={() => handleHapus(item.id)} className="bg-red-100 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-500 hover:text-white font-bold transition-colors">
                          HAPUS
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}