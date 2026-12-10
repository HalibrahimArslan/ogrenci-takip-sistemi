import { PageHeader } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { yoneticiGerekli } from '@/lib/oturum';
import { aktifDonem } from '@/lib/sorgular';
import { gunEkle } from '@/lib/tarih';
import { RolloverWizard } from './RolloverWizard';

export const metadata = { title: 'Yeni döneme geç' };

/** Suggests the next class name: "7-A" → "8-A", "LGS-1" stays. */
function suggestName(name: string) {
  const m = name.match(/^(\d+)(.*)$/);
  return m ? `${Number(m[1]) + 1}${m[2]}` : name;
}

export default async function NewPeriodPage() {
  await yoneticiGerekli();
  const current = aktifDonem();
  const classrooms = hepsi<{ id: number; ad: string; ogretmen: string | null }>(
    `SELECT s.id, s.ad, k.ad || ' ' || k.soyad AS ogretmen FROM siniflar s LEFT JOIN kullanicilar k ON k.id = s.sinif_ogretmeni_id
     WHERE s.donem_id = ? ORDER BY s.ad`,
    current.id,
  );
  const students = hepsi<{ id: number; ad: string; soyad: string; sinif_id: number; okul_no: string }>(
    `SELECT o.id, o.ad, o.soyad, o.sinif_id, o.okul_no FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id
     WHERE s.donem_id = ? AND o.aktif = 1 ORDER BY CAST(o.okul_no AS INTEGER), o.ad`,
    current.id,
  );
  const start = gunEkle(current.bitis, 1);
  return (
    <div>
      <PageHeader title="Yeni döneme geç" subtitle={`Aktif dönem: ${current.ad}`} backHref="/kurum/donemler" />
      <RolloverWizard
        currentName={current.ad}
        suggestedStart={start}
        suggestedEnd={gunEkle(start, 364)}
        classrooms={classrooms.map((c) => ({ id: c.id, name: c.ad, teacher: c.ogretmen, suggestedName: suggestName(c.ad) }))}
        students={students.map((s) => ({ id: s.id, name: `${s.ad} ${s.soyad}`, classroomId: s.sinif_id, number: s.okul_no }))}
      />
    </div>
  );
}
