import './globals.css';
import Sidebar from '@/components/Sidebar';

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="flex bg-gray-50 min-h-screen">
        <Sidebar />
        {/* Margin Left 64 (w-64) agar konten tidak tertutup Sidebar yang fixed */}
        <main className="flex-1 ml-64 overflow-x-hidden">
          {children}
        </main>
      </body>
    </html>
  );
}