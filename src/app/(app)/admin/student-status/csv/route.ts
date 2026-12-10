import type { NextRequest } from 'next/server';
import { getInstitutionName, getCurrentUser } from '@/lib/session';
import { getToday } from '@/lib/date';
import { makeFileName, listStatusRows, parseFilters } from '../studentStatusData';

/** Hücre: ; " veya satır sonu içeriyorsa tırnakla. Formül enjeksiyonuna karşı =,+,-,@ ile başlayan metne ' eklenir. */
function csvCell(v: string | number | null): string {
  if (v === null) return '';
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const formatDateTurkish = (iso: string | null) => (iso ? iso.split('-').reverse().join('.') : '');
const formatRate = (o: number | null) => (o === null ? '' : o.toFixed(1).replace('.', ','));

/** Filtrelenmiş öğrenci durumu listesi; Excel (Türkçe) için UTF-8 BOM ve ; ayırıcı. */
export async function GET(request: NextRequest) {
  if (!getInstitutionName()) return new Response('Kurulum tamamlanmadı.', { status: 401 });
  const k = await getCurrentUser();
  if (!k || k.role !== 'admin') return new Response('Bu dosyayı yalnızca yönetici indirebilir.', { status: 401 });

  const filter = parseFilters(Object.fromEntries(request.nextUrl.searchParams));
  const rows = listStatusRows(filter);

  const title = ['Öğrenci no', 'Ad', 'Soyad', 'Sınıf', 'Durum', 'Geldi', 'Gelmedi', 'Geç kaldı', 'İzinli', 'Devam oranı (%)', 'Son devamsızlık', 'Bildirim', 'Veli sayısı'];
  const csvBody = rows.map((r) =>
    [
      r.studentNumber,
      r.firstName,
      r.lastName,
      r.classroomName,
      r.isActive ? 'Aktif' : 'Pasif',
      r.presentCount,
      r.absentCount,
      r.lateCount,
      r.excusedCount,
      formatRate(r.rate),
      formatDateTurkish(r.lastAbsence),
      r.wasNotified === null ? '' : r.wasNotified ? 'Bildirildi' : 'Bekliyor',
      r.guardianCount,
    ]
      .map(csvCell)
      .join(';'),
  );
  const message = '﻿' + [title.map(csvCell).join(';'), ...csvBody].join('\r\n') + '\r\n';
  const firstName = `ogrenci-durumu-${makeFileName(filter.period.name)}-${getToday()}.csv`;

  return new Response(message, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${firstName}"`,
      'Cache-Control': 'no-store',
    },
  });
}
