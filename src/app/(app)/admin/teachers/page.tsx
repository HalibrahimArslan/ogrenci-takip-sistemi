import Link from 'next/link';
import { Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { formatPhone } from '@/lib/validation';
import { requireAdmin } from '@/lib/session';
import { listUsers, listClassrooms } from '@/lib/queries';

export const metadata = { title: 'Öğretmenler' };

export default async function TeachersPage() {
  await requireAdmin();
  const s = listClassrooms();
  return (
    <div>
      <PageHeader
        title="Öğretmenler"
        backHref="/admin"
        trailing={
          <Link href="/admin/teachers/new" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Öğretmen ekle</span>
          </Link>
        }
      />
      <Card className="overflow-hidden">
        {listUsers().map((k) => {
          const classroom = s.filter((x) => x.homeroomTeacherId === k.id).map((x) => x.name);
          return (
            <ListRow
              key={k.id}
              href={`/admin/teachers/${k.id}`}
              title={`${k.firstName} ${k.lastName}`}
              subtitle={[k.username, k.phone ? formatPhone(k.phone) : null, classroom.length ? classroom.join(', ') : null].filter(Boolean).join(' · ')}
              trailing={!k.isActive ? <Badge tone="danger">Pasif</Badge> : k.role === 'admin' ? <Badge tone="info">Yönetici</Badge> : undefined}
            />
          );
        })}
      </Card>
    </div>
  );
}
