import { ConfirmButton } from '@/components/ConfirmButton';
import { SubjectForm } from '@/components/SubjectForm';
import { Section, EmptyState, Card, PageHeader, ListRow } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { dersTanimSil, ornekDersleriEkle } from '@/lib/eylemler/kurum';
import { yoneticiGerekli } from '@/lib/oturum';

export const metadata = { title: 'Dersler' };

export default async function SubjectsPage() {
  await yoneticiGerekli();
  const liste = hepsi<{ id: number; ad: string; kayit: number }>(
    'SELECT d.id, d.ad, (SELECT COUNT(*) FROM ders_kayitlari k WHERE k.ders_id = d.id) AS kayit FROM dersler d ORDER BY d.ad',
  );
  return (
    <div className="max-w-2xl">
      <PageHeader title="Dersler" subtitle="Ders kaydında seçilen ders listesi" backHref="/kurum" />
      <Card className="p-4">
        <SubjectForm />
      </Card>
      <Section title={`Dersler (${liste.length})`} />
      {liste.length === 0 ? (
        <Card>
          <EmptyState message="Henüz ders yok." icon="book" />
          <form action={ornekDersleriEkle} className="pb-6 text-center">
            <button className="btn-secondary">Örnek dersleri ekle</button>
          </form>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {liste.map((d) => (
            <ListRow
              key={d.id}
              title={d.ad}
              subtitle={d.kayit ? `${d.kayit} ders kaydı` : undefined}
              trailing={
                d.kayit ? undefined : (
                  <ConfirmButton action={dersTanimSil.bind(null, d.id)} question={`${d.ad} silinsin mi?`} className="btn-text text-absent">
                    Sil
                  </ConfirmButton>
                )
              }
            />
          ))}
        </Card>
      )}
    </div>
  );
}
