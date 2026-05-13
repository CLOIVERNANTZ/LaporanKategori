"use client";
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';

export default function UploadPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [allData, setAllData] = useState([]);
  const [previewData, setPreviewData] = useState([]);

  const handleFilePreview = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setStatus('Menganalisa struktur Excel...');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: "A", defval: "", range: 4 });

        const { data: masterData } = await supabase.from('master_kategori').select('*');

        let lastInv = "", lastCabang = "-", lastBulan = "-";

        const processed = rawJson.map((row, index) => {
          if (row['E']) lastInv = String(row['E']).trim();
          if (row['V']) lastCabang = String(row['V']).trim();
          if (row['W']) lastBulan = String(row['W']).trim();

          const namaBarang = row['J'] ? String(row['J']).trim() : "";
          const qty = row['L'];
          if (!namaBarang || !qty) return null;

          let kategoriInduk = "Uncategorized";
          let kategoriAcp = "-";
          let sisiData = "1 SISI";

          if (masterData) {
            for (const master of masterData) {
              try {
                if (new RegExp(master.keyword_regex.trim(), 'i').test(namaBarang)) {
                  kategoriInduk = master.kategori_induk;
                  kategoriAcp = master.kategori_acp || "-";  // Tarik dari master
                  sisiData = master.sisi || "1 SISI";
                  break;
                }
              } catch (e) {}
            }
          }

          const rawKey = `${lastInv}_${namaBarang}_${qty}_${index}`;
          
          return {
            unique_key: rawKey.replace(/\s+/g, '').toUpperCase(),
            no_invoice: lastInv,
            nama_customer: row['P'] ? String(row['P']).trim() : "-", // FIX KOLOM P
            nama_salesmen: row['Q'] ? String(row['Q']).trim() : "-", // FIX KOLOM Q
            nama_barang_raw: namaBarang,
            qty: parseFloat(qty) || 0,
            satuan: row['M'] ? String(row['M']).trim() : "-",
            harga_inc: parseFloat(row['N']) || 0,
            brand_raw: row['S'] ? String(row['S']).trim() : "-",
            tipe_barang_raw: row['T'] ? String(row['T']).trim() : "",
            category_raw: row['U'] ? String(row['U']).trim() : "-",
            cabang: lastCabang,
            bulan: lastBulan,
            kategori_induk: kategoriInduk,
            kategori_acp: kategoriAcp, // Tambahkan baris ini
            sisi: sisiData,
            tanggal_inv: "2026-01-01"
          };
        }).filter(Boolean);

        setAllData(processed);
        setPreviewData(processed.slice(0, 5)); // Tampilkan 5 baris pertama saja
        setStatus(`✅ Preview Siap: ${processed.length} baris terbaca.`);
      } catch (err) {
        setStatus(`❌ Gagal: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const uploadToSupabase = async () => {
    setLoading(true);
    setStatus('Sedang mengupload ke Database...');
    try {
      for (let i = 0; i < allData.length; i += 500) {
        const chunk = allData.slice(i, i + 500);
        const { error } = await supabase.from('transaksi_penjualan').upsert(chunk, { onConflict: 'unique_key' });
        if (error) throw error;
      }
      setStatus(`🚀 Sukses! ${allData.length} data tersimpan.`);
      setAllData([]);
      setPreviewData([]);
    } catch (err) {
      setStatus(`❌ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-black mb-6 text-blue-900 uppercase">Upload Data Excel</h1>
      
      <div className="bg-white p-6 rounded-2xl shadow-md border border-blue-100 mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Pilih File Laporan Penjualan (.xlsx)</label>
          <input type="file" onChange={handleFilePreview} className="w-full border-2 border-dashed border-blue-200 p-4 rounded-xl cursor-pointer hover:bg-blue-50 transition-colors" disabled={loading} />
        </div>
        {allData.length > 0 && (
          <button onClick={uploadToSupabase} disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-black shadow-lg transition-transform hover:scale-105">
            {loading ? '⏳ PROSES...' : '🚀 UPLOAD KE DATABASE'}
          </button>
        )}
      </div>
      
      <p className="mb-4 font-black text-blue-600 bg-blue-50 inline-block px-4 py-2 rounded-lg">{status}</p>

      {/* PREVIEW TABEL */}
      {previewData.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gray-800 p-3 text-white text-xs flex justify-between items-center">
            <span className="font-bold">👀 PREVIEW 5 BARIS PERTAMA (Tabel bisa digeser kanan-kiri)</span>
            <span className="bg-gray-600 px-2 py-1 rounded text-[10px]">Terdapat {Object.keys(previewData[0]).length} Kolom</span>
          </div>
          
          {/* overflow-x-auto memungkinkan tabel di-scroll horizontal */}
          <div className="overflow-x-auto pb-2 custom-scrollbar">
            {/* whitespace-nowrap mencegah teks turun ke bawah */}
            <table className="w-full text-[10px] text-left border-collapse whitespace-nowrap">
              <thead className="bg-gray-100 text-gray-700 sticky top-0">
                <tr>
                  {Object.keys(previewData[0]).map((key, idx) => (
                    <th key={idx} className="p-1.5 border border-gray-300 uppercase tracking-tighter bg-gray-200 font-black">
                      {key.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {previewData.map((row, i) => (
                  <tr key={i} className="hover:bg-blue-50 transition-colors">
                    {Object.values(row).map((val, idx) => (
                      <td key={idx} className="p-1.5 border-r border-gray-100 max-w-[200px] truncate" title={val}>
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}