'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import {
  X,
  Printer,
  FileText,
  Clock,
  Camera,
  CalendarDays,
  MapPin,
  Phone,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { printDocument } from '@/lib/print';
import type { Availability, Booking, StudioSettings } from '@/lib/types';

interface CalendarPdfModalProps {
  availability: Availability[];
  bookings?: Booking[];
  studioSettings: StudioSettings;
  onClose: () => void;
}

type TabMode = 'pg_schedule' | 'availability';
type TimeFilterMode = 'all' | 'daily' | 'range' | 'weekly' | 'monthly';

function parseTimeToMinutes(timeStr?: string): number {
  if (!timeStr) return 0;
  // Menangani format jam: "07:00", "7:00", "07.00", "15:00", "7", "15"
  const clean = timeStr.trim().replace('.', ':');
  const parts = clean.split(':');
  const hour = parseInt(parts[0], 10) || 0;
  const minute = parseInt(parts[1], 10) || 0;
  return hour * 60 + minute;
}

function formatFullDateWithDay(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const cleanDate = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
    const d = new Date(cleanDate);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

// Stempel Resmi Tim PG Lapangan (Fotografer Margasera)
function PgCrewStamp() {
  return (
    <div className="relative flex items-center justify-center select-none pointer-events-none">
      <svg
        viewBox="0 0 100 100"
        className="w-13 h-13 text-[#0055b3] opacity-85 -rotate-12 filter drop-shadow-xs"
        fill="currentColor"
      >
        <defs>
          <path id="pgPathTop" d="M 18,50 A 32,32 0 1,1 82,50" fill="none" />
          <path id="pgPathBottom" d="M 18,50 A 32,32 0 0,0 82,50" fill="none" />
        </defs>

        {/* Double Border Luar Khas Stempel Basah */}
        <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 1.5" />
        <circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" strokeWidth="1.2" />

        {/* Bintang Pembatas Kiri & Kanan */}
        <text x="14" y="52" fontSize="5" textAnchor="middle" fill="currentColor">★</text>
        <text x="86" y="52" fontSize="5" textAnchor="middle" fill="currentColor">★</text>

        {/* Teks Melingkar Atas */}
        <text fontSize="5.5" fontWeight="900" letterSpacing="0.8" fill="currentColor">
          <textPath href="#pgPathTop" startOffset="50%" textAnchor="middle">
            MARGASERA PHOTOGRAPHY
          </textPath>
        </text>

        {/* Teks Melingkar Bawah */}
        <text fontSize="4.6" fontWeight="bold" letterSpacing="0.6" fill="currentColor">
          <textPath href="#pgPathBottom" startOffset="50%" textAnchor="middle">
            TIM DOKUMENTASI PG
          </textPath>
        </text>

        {/* Kotak Garis Tengah */}
        <line x1="31" y1="41" x2="69" y2="41" stroke="currentColor" strokeWidth="0.8" />
        <text x="50" y="47.5" textAnchor="middle" fontSize="6.2" fontWeight="900" letterSpacing="0.6" fill="currentColor">
          CREW FIELD
        </text>
        <text x="50" y="55" textAnchor="middle" fontSize="4.8" fontWeight="bold" letterSpacing="0.5" fill="currentColor">
          OPERASIONAL
        </text>
        <line x1="31" y1="58.5" x2="69" y2="58.5" stroke="currentColor" strokeWidth="0.8" />
      </svg>
    </div>
  );
}

// Stempel Resmi Studio Margasera (Official Company Stamp untuk Penanggung Jawab)
function StudioOfficialStamp() {
  return (
    <div className="relative flex items-center justify-center select-none pointer-events-none">
      <svg
        viewBox="0 0 100 100"
        className="w-13 h-13 text-[#0055b3] opacity-80 -rotate-6 filter drop-shadow-xs"
        fill="currentColor"
      >
        <defs>
          <path id="studioPathTop" d="M 18,50 A 32,32 0 1,1 82,50" fill="none" />
          <path id="studioPathBottom" d="M 18,50 A 32,32 0 0,0 82,50" fill="none" />
        </defs>

        {/* Double Border Luar Khas Stempel Basah */}
        <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 1.5" />
        <circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" strokeWidth="1.2" />

        {/* Bintang Pembatas Kiri & Kanan */}
        <text x="14" y="52" fontSize="5" textAnchor="middle" fill="currentColor">★</text>
        <text x="86" y="52" fontSize="5" textAnchor="middle" fill="currentColor">★</text>

        {/* Teks Melingkar Atas */}
        <text fontSize="5.5" fontWeight="900" letterSpacing="0.8" fill="currentColor">
          <textPath href="#studioPathTop" startOffset="50%" textAnchor="middle">
            MARGASERA STUDIO
          </textPath>
        </text>

        {/* Teks Melingkar Bawah */}
        <text fontSize="4.6" fontWeight="bold" letterSpacing="0.6" fill="currentColor">
          <textPath href="#studioPathBottom" startOffset="50%" textAnchor="middle">
            PAMEKASAN - MADURA
          </textPath>
        </text>

        {/* Kotak Garis Tengah */}
        <line x1="31" y1="41" x2="69" y2="41" stroke="currentColor" strokeWidth="0.8" />
        <text x="50" y="47.5" textAnchor="middle" fontSize="6.2" fontWeight="900" letterSpacing="0.6" fill="currentColor">
          APPROVED
        </text>
        <text x="50" y="55" textAnchor="middle" fontSize="4.8" fontWeight="bold" letterSpacing="0.5" fill="currentColor">
          MANAGEMENT
        </text>
        <line x1="31" y1="58.5" x2="69" y2="58.5" stroke="currentColor" strokeWidth="0.8" />
      </svg>
    </div>
  );
}

export function CalendarPdfModal({
  availability,
  bookings = [],
  studioSettings,
  onClose,
}: CalendarPdfModalProps) {
  // Mode Tab: Default ke Jadwal Kerja Tim PG (sesuai kebutuhan operasional)
  const [activeTab, setActiveTab] = useState<TabMode>('pg_schedule');

  // Waktu hari ini & bulan ini sebagai default
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const currentMonthStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // Filter state untuk Jadwal PG
  const [timeFilterMode, setTimeFilterMode] = useState<TimeFilterMode>('all');
  const [dailyDate, setDailyDate] = useState<string>(todayStr);
  const [rangeStart, setRangeStart] = useState<string>(todayStr);
  const [rangeEnd, setRangeEnd] = useState<string>(() => {
    // Default 3 hari ke depan untuk contoh rentang (misal 11-13)
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [monthlyMonth, setMonthlyMonth] = useState<string>(currentMonthStr);

  // Filter state untuk Mode Ketersediaan Studio (Lama)
  const [availFilterMode, setAvailFilterMode] = useState<'all' | 'booked' | 'blocked'>('all');

  // Perhitungan tanggal mingguan (7 hari mulai hari ini)
  const weeklyEndDate = useMemo(() => {
    const start = new Date(dailyDate || todayStr);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return end.toISOString().split('T')[0];
  }, [dailyDate, todayStr]);

  // Filter & Urutan Jadwal PG:
  // - Yang selesai (completed) dan dibatalkan (cancelled) TIDAK ditampilkan, hanya yang aktif / belum selesai.
  // - Mengurutkan tanggal ASCENDING, dan jika tanggal sama maka diurutkan berdasar jam (misal jam 07:00 sebelum jam 15:00).
  const displayedBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        // Yang selesai dan yang dibatalkan tidak ditampilkan
        if (b.status === 'completed' || b.status === 'cancelled') {
          return false;
        }

        const bDate = (b.bookingDate || '').split('T')[0];

        // Filter Waktu: Harian, Rentang (11-13), Mingguan, Bulanan, Semua
        if (timeFilterMode === 'daily') {
          if (bDate !== dailyDate) return false;
        } else if (timeFilterMode === 'range') {
          if (rangeStart && bDate < rangeStart) return false;
          if (rangeEnd && bDate > rangeEnd) return false;
        } else if (timeFilterMode === 'weekly') {
          const wStart = dailyDate || todayStr;
          if (bDate < wStart || bDate > weeklyEndDate) return false;
        } else if (timeFilterMode === 'monthly') {
          if (!bDate.startsWith(monthlyMonth)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Urutkan tanggal terlebih dahulu (ascending)
        const dateA = (a.bookingDate || '').split('T')[0];
        const dateB = (b.bookingDate || '').split('T')[0];
        if (dateA !== dateB) {
          return dateA.localeCompare(dateB);
        }

        // Jika tanggal sama, urutkan berdasarkan jam mulai (misal jam 7 pagi sebelum jam 15 sore)
        const timeA = parseTimeToMinutes(a.startTime);
        const timeB = parseTimeToMinutes(b.startTime);
        return timeA - timeB;
      });
  }, [
    bookings,
    timeFilterMode,
    dailyDate,
    rangeStart,
    rangeEnd,
    monthlyMonth,
    weeklyEndDate,
    todayStr,
  ]);

  // Filter Ketersediaan Studio (Lama)
  const displayedAvailability = useMemo(() => {
    return availability
      .filter((a) => {
        if (availFilterMode === 'booked') return a.status === 'booked' || a.status === 'almost_full';
        if (availFilterMode === 'blocked') return a.status === 'blocked';
        return true;
      })
      .sort((a, b) => (a.date > b.date ? 1 : -1));
  }, [availability, availFilterMode]);

  // Label periode untuk dokumen cetak PG
  const periodLabelText = useMemo(() => {
    if (timeFilterMode === 'daily') {
      return `Harian: ${formatFullDateWithDay(dailyDate)}`;
    }
    if (timeFilterMode === 'range') {
      return `Rentang Tanggal: ${formatDate(rangeStart)} s/d ${formatDate(rangeEnd)}`;
    }
    if (timeFilterMode === 'weekly') {
      return `Mingguan (7 Hari): ${formatDate(dailyDate || todayStr)} s/d ${formatDate(weeklyEndDate)}`;
    }
    if (timeFilterMode === 'monthly') {
      const [year, month] = monthlyMonth.split('-');
      const d = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
      return `Bulanan: ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d)}`;
    }
    return 'Semua Jadwal Terdaftar';
  }, [timeFilterMode, dailyDate, rangeStart, rangeEnd, weeklyEndDate, monthlyMonth, todayStr]);

  const handlePrint = () => {
    if (activeTab === 'pg_schedule') {
      printDocument('margasera-pg-schedule-doc', `Jadwal_Tugas_PG_${periodLabelText.replace(/[^a-zA-Z0-9]/g, '_')}`);
    } else {
      printDocument('margasera-calendar-schedule-doc', 'Jadwal_Ketersediaan_Margasera');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Toolbar Header */}
        <div className="flex flex-col gap-3 px-5 sm:px-6 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0066CC]" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  Cetak Jadwal &amp; Lembar Tugas
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {activeTab === 'pg_schedule'
                    ? `Menampilkan ${displayedBookings.length} jadwal tugas aktif (Belum Selesai) untuk tim PG & Dokumentasi Lapangan`
                    : `Menampilkan ${displayedAvailability.length} data ketersediaan slot & libur studio`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-[#0066CC] hover:bg-[#0055b3] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / Simpan PDF</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                title="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Navigasi Mode */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-zinc-200/60 dark:border-zinc-800/60">
            <div className="flex items-center gap-1.5 p-1 bg-zinc-200/80 dark:bg-zinc-800 rounded-xl text-xs font-medium">
              <button
                onClick={() => setActiveTab('pg_schedule')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'pg_schedule'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-bold shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
              >
                <Camera className="w-3.5 h-3.5 text-[#0066CC]" />
                <span>Jadwal Tim PG ({displayedBookings.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('availability')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'availability'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-bold shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
              >
                <CalendarDays className="w-3.5 h-3.5 text-amber-600" />
                <span>Ketersediaan Studio ({availability.length})</span>
              </button>
            </div>

            {/* Kontrol Filter Khusus Jadwal PG */}
            {activeTab === 'pg_schedule' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Pilihan Waktu (Pills) */}
                <div className="flex items-center p-0.5 bg-zinc-200/80 dark:bg-zinc-800 rounded-lg font-mono text-[11px]">
                  <button
                    onClick={() => setTimeFilterMode('all')}
                    className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${timeFilterMode === 'all'
                      ? 'bg-white dark:bg-zinc-900 font-bold text-zinc-950 dark:text-zinc-100 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                  >
                    Semua
                  </button>
                  <button
                    onClick={() => setTimeFilterMode('daily')}
                    className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${timeFilterMode === 'daily'
                      ? 'bg-white dark:bg-zinc-900 font-bold text-zinc-950 dark:text-zinc-100 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                  >
                    Harian
                  </button>
                  <button
                    onClick={() => setTimeFilterMode('range')}
                    className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${timeFilterMode === 'range'
                      ? 'bg-white dark:bg-zinc-900 font-bold text-zinc-950 dark:text-zinc-100 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                  >
                    Rentang
                  </button>
                  <button
                    onClick={() => setTimeFilterMode('weekly')}
                    className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${timeFilterMode === 'weekly'
                      ? 'bg-white dark:bg-zinc-900 font-bold text-zinc-950 dark:text-zinc-100 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                  >
                    Mingguan
                  </button>
                  <button
                    onClick={() => setTimeFilterMode('monthly')}
                    className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${timeFilterMode === 'monthly'
                      ? 'bg-white dark:bg-zinc-900 font-bold text-zinc-950 dark:text-zinc-100 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                  >
                    Bulanan
                  </button>
                </div>

                {/* Input Tanggal Dinamis Sesuai Mode */}
                {timeFilterMode === 'daily' && (
                  <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                    <span className="text-[10px] text-zinc-500 font-mono">Tgl:</span>
                    <input
                      type="date"
                      value={dailyDate}
                      onChange={(e) => setDailyDate(e.target.value)}
                      className="text-xs bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                )}

                {timeFilterMode === 'range' && (
                  <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                    <input
                      type="date"
                      value={rangeStart}
                      onChange={(e) => setRangeStart(e.target.value)}
                      className="text-xs bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono cursor-pointer"
                    />
                    <span className="text-zinc-400 text-xs">s/d</span>
                    <input
                      type="date"
                      value={rangeEnd}
                      onChange={(e) => setRangeEnd(e.target.value)}
                      className="text-xs bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                )}

                {timeFilterMode === 'weekly' && (
                  <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                    <span className="text-[10px] text-zinc-500 font-mono">Mulai:</span>
                    <input
                      type="date"
                      value={dailyDate}
                      onChange={(e) => setDailyDate(e.target.value)}
                      className="text-xs bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                )}

                {timeFilterMode === 'monthly' && (
                  <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                    <span className="text-[10px] text-zinc-500 font-mono">Bulan:</span>
                    <input
                      type="month"
                      value={monthlyMonth}
                      onChange={(e) => setMonthlyMonth(e.target.value)}
                      className="text-xs bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Kontrol Filter Mode Ketersediaan Studio (Lama) */}
            {activeTab === 'availability' && (
              <div className="flex items-center p-0.5 bg-zinc-200/80 dark:bg-zinc-800 rounded-lg text-xs font-mono">
                <button
                  onClick={() => setAvailFilterMode('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${availFilterMode === 'all'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                >
                  Semua ({availability.length})
                </button>
                <button
                  onClick={() => setAvailFilterMode('booked')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${availFilterMode === 'booked'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                >
                  Booked
                </button>
                <button
                  onClick={() => setAvailFilterMode('blocked')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${availFilterMode === 'blocked'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                >
                  Libur
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Document Body */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-zinc-100 dark:bg-zinc-950/50">
          {/* ============================================================== */}
          {/* DOKUMEN 1: JADWAL TUGAS TIM PG & CREW LAPANGAN                 */}
          {/* ============================================================== */}
          {activeTab === 'pg_schedule' ? (
            <div
              id="margasera-pg-schedule-doc"
              className="bg-white text-zinc-900 p-4 sm:p-7 print:p-0 border border-zinc-200 print:border-none mx-auto max-w-4xl text-xs space-y-3"
            >
              {/* Kop Dokumen */}
              <div className="flex items-center justify-between pb-3 border-b-2 border-zinc-800 print-flex-row">
                <div className="flex flex-col gap-1">
                  <div className="py-0.5 w-fit">
                    <Image
                      src="/logo.png"
                      alt="Margasera Logo"
                      width={140}
                      height={36}
                      className="h-7 w-auto object-contain"
                      priority
                    />
                  </div>
                  <div>
                    <h1 className="text-xs font-black uppercase tracking-wider text-zinc-950 font-sans">
                      {studioSettings.studioName || 'MARGASERA PHOTOGRAPHY'}
                    </h1>
                    <p className="text-[10px] text-zinc-600 font-sans leading-tight">
                      {studioSettings.address || 'Pamekasan, Madura, Jawa Timur'}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-sans leading-tight">
                      WhatsApp: {studioSettings.whatsapp || '0858-0613-8955'} | Email: {studioSettings.email || 'hello@margasera.id'}
                    </p>
                  </div>
                </div>

                <div className="text-right print-text-right">
                  <span className="inline-block px-2.5 py-0.5 bg-[#0066CC] text-white text-[9.5px] font-mono uppercase font-bold tracking-widest rounded-xs mb-1">
                    LEMBAR PENUGASAN OPERASIONAL
                  </span>
                  <h2 className="text-xs font-bold uppercase tracking-tight text-zinc-900">
                    Jadwal Tim PG &amp; Dokumentasi
                  </h2>
                  <p className="text-[10.5px] font-semibold text-zinc-700 font-sans">
                    {periodLabelText}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-mono">
                    Total: <strong>{displayedBookings.length} Agenda Aktif</strong> | Dicetak: {formatDate(todayStr)}
                  </p>
                </div>
              </div>

              {/* Tabel Jadwal Tugas PG */}
              <div className="overflow-x-auto rounded-md border border-zinc-300">
                <table className="w-full text-left text-[10px] border-collapse">
                  <thead className="bg-zinc-100 text-zinc-800 font-bold border-b border-zinc-300 text-[9px] font-mono uppercase">
                    <tr>
                      <th className="py-2 px-2 border-r border-zinc-200 text-center w-8">No</th>
                      <th className="py-2 px-2.5 border-r border-zinc-200 w-36">Tanggal &amp; Jam</th>
                      <th className="py-2 px-2.5 border-r border-zinc-200 w-44">Klien &amp; WhatsApp</th>
                      <th className="py-2 px-2.5 border-r border-zinc-200">Lokasi / Alamat Acara</th>
                      <th className="py-2 px-2.5 border-r border-zinc-200 w-36">Layanan &amp; Paket</th>
                      <th className="py-2 px-2 border-r border-zinc-200 text-center w-24">Status</th>
                      <th className="py-2 px-2.5 text-left w-48 font-bold">Catatan / Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 font-sans">
                    {displayedBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-zinc-400 italic">
                          Tidak ada jadwal kegiatan PG yang aktif / belum selesai pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      displayedBookings.map((b, idx) => {
                        return (
                          <tr
                            key={b.id || idx}
                            className={`hover:bg-zinc-50/70 transition-colors ${idx % 2 === 1 ? 'bg-zinc-50/40' : ''
                              }`}
                          >
                            {/* No */}
                            <td className="py-2 px-2 border-r border-zinc-200 text-center font-mono font-bold text-zinc-500">
                              {idx + 1}
                            </td>

                            {/* Tanggal & Jam (Diurutkan jam pagi 07:00 lalu 15:00) */}
                            <td className="py-2 px-2.5 border-r border-zinc-200 align-top">
                              <div className="font-bold text-zinc-950 text-[10.5px]">
                                {formatFullDateWithDay(b.bookingDate)}
                              </div>
                              <div className="font-mono text-amber-900 font-bold text-[9.5px] mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-700 shrink-0 inline" />
                                <span>
                                  {b.startTime
                                    ? `${b.startTime}${b.endTime ? ` - ${b.endTime}` : ''} WIB`
                                    : 'Jam Konfirmasi'}
                                </span>
                              </div>
                            </td>

                            {/* Klien & WhatsApp */}
                            <td className="py-2 px-2.5 border-r border-zinc-200 align-top">
                              <strong className="text-zinc-950 font-bold text-[10.5px] block leading-tight">
                                {b.customerName}
                              </strong>
                              {b.whatsapp ? (
                                <a
                                  href={`https://wa.me/${b.whatsapp.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono text-emerald-800 font-bold text-[10px] mt-0.5 flex items-center gap-1 hover:underline"
                                >
                                  <Phone className="w-2.5 h-2.5 text-emerald-700 shrink-0" />
                                  <span>{b.whatsapp}</span>
                                </a>
                              ) : (
                                <span className="text-zinc-400 font-mono text-[9px]">-</span>
                              )}
                            </td>

                            {/* Alamat / Lokasi Acara */}
                            <td className="py-2 px-2.5 border-r border-zinc-200 align-top">
                              <div className="flex items-start gap-1">
                                <MapPin className="w-3 h-3 text-rose-600 shrink-0 mt-0.5" />
                                <span className="font-semibold text-zinc-900 text-[10px] leading-tight block">
                                  {b.location || 'Studio Margasera (Indoor)'}
                                </span>
                              </div>
                            </td>

                            {/* Layanan & Paket */}
                            <td className="py-2 px-2.5 border-r border-zinc-200 align-top">
                              <div className="font-bold text-zinc-900 text-[10px]">
                                {b.serviceName || 'Foto Studio'}
                              </div>
                              <div className="text-zinc-600 text-[9.5px]">
                                {b.packageName || '-'}
                              </div>
                            </td>

                            {/* Penanda Selesai dan Belum */}
                            <td className="py-2 px-2 border-r border-zinc-200 align-top text-center">
                              <span className="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase font-mono bg-amber-100 text-amber-900 border border-amber-300">
                                ⏳ BELUM
                              </span>
                              {b.status === 'pending' && (
                                <span className="block text-[8px] text-zinc-500 font-mono mt-0.5">
                                  (Menunggu DP)
                                </span>
                              )}
                            </td>

                            {/* Catatan / Keterangan Khusus Lapangan */}
                            <td className="py-2 px-2.5 align-top">
                              {b.notes ? (
                                <div className="text-[9.5px] text-zinc-800 leading-snug font-medium">
                                  {b.notes}
                                </div>
                              ) : (
                                <span className="text-zinc-400 italic text-[9px]">- Tidak ada catatan -</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Petunjuk Operasional Lapangan & Tanda Tangan */}
              <div className="pt-3 border-t border-zinc-300 flex justify-between items-end text-[10px] text-zinc-600 print-flex-row print-avoid-break">
                <div className="flex flex-col gap-0.5 text-[9px] max-w-md">
                  <strong className="text-zinc-900 font-bold uppercase font-mono text-[9.5px]">
                    SOP Tim Fotografer (PG) Margasera:
                  </strong>
                  <span>• Wajib tiba di lokasi minimal 30 menit sebelum jadwal sesi dimulai.</span>
                  <span>• Pastikan baterai kamera terisi penuh, kartu memori telah diformat &amp; dicek.</span>
                  <span>• Lakukan konfirmasi nomor WhatsApp klien H-1 atau sebelum berangkat.</span>
                  <span>• Periksa catatan khusus klien dan pastikan backup file langsung dilakukan setelah pemotretan.</span>
                </div>

                <div className="flex items-end gap-8 print-text-right">
                  {/* Kolom Tanda Tangan PG */}
                  <div className="text-center flex flex-col items-center">
                    <span className="text-[9px] font-mono text-zinc-500">PG Bertugas:</span>
                    <div className="h-14 w-28 border-b border-zinc-400 flex items-center justify-center relative my-0.5">
                      <PgCrewStamp />
                    </div>
                    <strong className="text-zinc-900 font-semibold font-mono text-[9.5px] mt-0.5">
                      Team PG Margasera
                    </strong>
                    <span className="font-mono text-[8px] text-zinc-500">( Nama &amp; TTD Lapangan )</span>
                  </div>

                  {/* Kolom Tanda Tangan Koordinator / CEO */}
                  <div className="text-center flex flex-col items-center">
                    <span className="text-[9px] font-mono text-zinc-500">Penanggung Jawab:</span>
                    <div className="h-14 w-28 border-b border-zinc-400 flex items-center justify-center relative my-0.5">
                      <Image
                        src="/ttd.PNG"
                        alt="Tanda Tangan Margasera"
                        width={120}
                        height={50}
                        className="h-11 w-auto object-contain z-10"
                        priority
                      />
                      <div className="absolute -left-2 -top-1 opacity-80 pointer-events-none z-0">
                        <StudioOfficialStamp />
                      </div>
                    </div>
                    <strong className="text-zinc-900 font-semibold font-mono text-[9.5px] mt-0.5">
                      ROYFAL ALIM, S.Kom
                    </strong>
                    <span className="font-mono text-[8.5px] text-zinc-500">Studio Manager / CEO</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ============================================================== */
            /* DOKUMEN 2: KETERSEDIAAN STUDIO & REKAP LIBUR (MODE LAMA)       */
            /* ============================================================== */
            <div
              id="margasera-calendar-schedule-doc"
              className="bg-white text-zinc-900 p-4 sm:p-6 print:p-0 border border-zinc-200 print:border-none mx-auto max-w-4xl text-xs space-y-2"
            >
              {/* Kop Dokumen */}
              <div className="flex items-center justify-between pb-2.5 border-b border-zinc-300 print-flex-row">
                <div className="flex flex-col gap-1">
                  <div className="py-0.5 w-fit">
                    <Image
                      src="/logo.png"
                      alt="Margasera Logo"
                      width={140}
                      height={36}
                      className="h-7 w-auto object-contain"
                      priority
                    />
                  </div>
                  <div>
                    <h1 className="text-xs font-bold uppercase tracking-wider text-zinc-950 font-sans">
                      {studioSettings.studioName || 'MARGASERA PHOTOGRAPHY'}
                    </h1>
                    <p className="text-[10px] text-zinc-600 font-sans leading-tight">
                      {studioSettings.address || 'Pamekasan, Madura, Jawa Timur'}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-sans leading-tight">
                      WhatsApp: {studioSettings.whatsapp || '0858-0613-8955'} | Email: {studioSettings.email || 'hello@margasera.id'}
                    </p>
                  </div>
                </div>
                <div className="text-right print-text-right">
                  <span className="inline-block px-2 py-0.5 bg-zinc-900 text-white text-[9px] font-mono uppercase font-bold tracking-widest rounded-xs mb-0.5">
                    JADWAL &amp; KETERSEDIAAN
                  </span>
                  <p className="text-[11px] font-semibold text-zinc-800">
                    {availFilterMode === 'all'
                      ? `Seluruh Jadwal (${displayedAvailability.length} Tanggal)`
                      : availFilterMode === 'booked'
                        ? `Jadwal Booked Klien (${displayedAvailability.length} Tanggal)`
                        : `Jadwal Libur Studio (${displayedAvailability.length} Tanggal)`}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-mono">
                    Dicetak: {formatDate(todayStr)}
                  </p>
                </div>
              </div>

              {/* Table of Schedules */}
              <div className="overflow-x-auto rounded-md border border-zinc-200">
                <table className="w-full text-left text-[10px] border-collapse">
                  <thead className="bg-zinc-100 text-zinc-700 font-semibold border-b border-zinc-300 text-[9px] font-mono uppercase">
                    <tr>
                      <th className="py-1.5 px-2 border-r border-zinc-200">Tanggal Event</th>
                      <th className="py-1.5 px-2 border-r border-zinc-200 text-center">Status</th>
                      <th className="py-1.5 px-2 border-r border-zinc-200">Kuota Slot</th>
                      <th className="py-1.5 px-2 border-r border-zinc-200">Rincian Klien &amp; Keterangan</th>
                      <th className="py-1.5 px-2 text-right">Sumber</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 font-sans">
                    {displayedAvailability.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-zinc-400 italic">
                          Tidak ada jadwal yang terdaftar pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      displayedAvailability.map((av, idx) => {
                        const weddingBookings = (av.weddingSlots || []).filter((w) => w.isBooked);
                        const regularBookings = av.bookedTimeSlots || [];
                        const isAutoBooking = weddingBookings.length > 0 || regularBookings.length > 0;

                        return (
                          <tr key={av.id || av.date} className={idx % 2 === 1 ? 'bg-zinc-50/50' : ''}>
                            {/* Tanggal */}
                            <td className="py-1.5 px-2 border-r border-zinc-200 whitespace-nowrap font-mono font-bold text-zinc-900 text-[10.5px]">
                              {formatDate(av.date)}
                            </td>

                            {/* Status */}
                            <td className="py-1.5 px-2 border-r border-zinc-200 whitespace-nowrap text-center">
                              <span
                                className={`inline-block px-1.5 py-0.2 rounded-xs text-[8.5px] font-bold uppercase font-mono ${av.status === 'booked'
                                  ? 'bg-rose-100 text-rose-800'
                                  : av.status === 'blocked'
                                    ? 'bg-zinc-200 text-zinc-800'
                                    : av.status === 'almost_full'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                              >
                                {av.status === 'blocked' ? 'Libur' : av.status.replace('_', ' ')}
                              </span>
                            </td>

                            {/* Kuota Slot */}
                            <td className="py-1.5 px-2 border-r border-zinc-200 whitespace-nowrap font-mono text-[9px] leading-tight">
                              <div>💍 Wed: <strong>{weddingBookings.length}/2</strong></div>
                              <div>📸 Sesi: <strong>{regularBookings.length}/6</strong></div>
                            </td>

                            {/* Rincian Klien */}
                            <td className="py-1.5 px-2 border-r border-zinc-200">
                              {av.notes && (
                                <p className="font-semibold text-zinc-900 text-[9.5px]">📝 {av.notes}</p>
                              )}
                              {isAutoBooking && (
                                <div className="space-y-0.5 text-[9px] text-zinc-700 leading-tight">
                                  {weddingBookings.map((w) => (
                                    <div key={w.id}>
                                      • 💍 <strong>{w.bookedBy || 'Client Wedding'}</strong> ({w.name})
                                    </div>
                                  ))}
                                  {regularBookings.map((rb, bIdx) => (
                                    <div key={bIdx}>
                                      • 📸 <strong>{rb.customerName}</strong> — {rb.serviceCategory} ({rb.startTime} - {rb.endTime})
                                    </div>
                                  ))}
                                </div>
                              )}
                              {!av.notes && !isAutoBooking && (
                                <span className="text-zinc-400 italic text-[9px]">
                                  Kunci manual libur studio
                                </span>
                              )}
                            </td>

                            {/* Sumber */}
                            <td className="py-1.5 px-2 text-right font-mono text-[9px] text-zinc-500 whitespace-nowrap">
                              {isAutoBooking ? 'Booking' : 'Manual'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Pengesahan */}
              <div className="pt-2.5 border-t border-zinc-300 flex justify-between items-end text-[10px] text-zinc-500 font-light print-flex-row print-avoid-break">
                <div className="flex flex-col gap-0.5 text-[9px]">
                  <strong className="text-zinc-800 font-semibold uppercase font-mono text-[9.5px]">Catatan Jadwal:</strong>
                  <span>• Laporan jadwal ini digenerate secara otomatis dari sistem internal Margasera.</span>
                  <span>• Mencakup pesanan klien yang terkonfirmasi serta jadwal libur studio.</span>
                  <span>• Total Jadwal Terdaftar: <strong>{availability.length} Tanggal</strong></span>
                </div>
                <div className="text-right flex flex-col items-end gap-0.5 print-text-right print-items-end">
                  <span className="text-[9px] font-mono text-zinc-400">Penanggung Jawab:</span>
                  <div className="h-12 w-28 border-b border-zinc-400 flex items-center justify-center relative my-0.5">
                    <Image
                      src="/ttd.PNG"
                      alt="Tanda Tangan Margasera"
                      width={120}
                      height={50}
                      className="h-11 w-auto object-contain z-10"
                      priority
                    />
                    <div className="absolute -left-2 -top-1 opacity-80 pointer-events-none z-0">
                      <StudioOfficialStamp />
                    </div>
                  </div>
                  <strong className="text-zinc-900 font-semibold font-mono text-[10.5px]">ROYFAL ALIM, S.Kom</strong>
                  <span className="font-mono text-[9px]">Chief Executive Officer(CEO)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
