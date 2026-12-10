import Link from 'next/link';
import { Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { telefonBicim } from '@/lib/validation';
import { yoneticiGerekli } from '@/lib/session';
import { kullanicilar, siniflar } from '@/lib/queries';

export const metadata = { title: 'Öğretmenler' };

export default async function TeachersPage() {
  await yoneticiGerekli();
  const s = siniflar();
  return (
    <div>
      <PageHeader
        title="Öğretmenler"
        backHref="/admin"
        trailing={
          <Link href="/admin/teachers/yeni" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Öğretmen ekle</span>
          </Link>
        }
      />
      <Card className="overflow-hidden">
        {kullanicilar().map((k) => {
          const sinif = s.filter((x) => x.sinif_ogretmeni_id === k.id).map((x) => x.ad);
          return (
            <ListRow
              key={k.id}
              href={`/admin/teachers/${k.id}`}
              title={`${k.ad} ${k.soyad}`}
              subtitle={[k.kullanici_adi, k.telefon ? telefonBicim(k.telefon) : null, sinif.length ? sinif.join(', ') : null].filter(Boolean).join(' · ')}
              trailing={!k.aktif ? <Badge tone="danger">Pasif</Badge> : k.rol === 'yonetici' ? <Badge tone="info">Yönetici</Badge> : undefined}
            />
          );
        })}
      </Card>
    </div>
  );
}
