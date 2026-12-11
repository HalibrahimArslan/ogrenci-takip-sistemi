import Link from 'next/link';
import { EmptyState, Icon, Card, PageHeader, ListRow } from '@/components/ui';
import { queryAll, queryOne } from '@/lib/db';
import { Pagination } from '@/components/Pagination';
import { getPageInfo, parsePage } from '@/lib/pagination';
import { requireUser } from '@/lib/session';
import { getActivePeriod } from '@/lib/queries';
import { formatDateTime } from '@/lib/date';

export const metadata = { title: 'Duyurular' };

export default async function AnnouncementsPage({ searchParams }: PageProps<'/announcements'>) {
  const k = await requireUser();
  const admin = k.role === 'admin';
  const sp = await searchParams;
  const scope = `d.period_id = ? ${admin ? '' : 'AND d.author_id = ?'}`;
  const scopeArgs = [getActivePeriod().id, ...(admin ? [] : [k.id])];
  const total = queryOne<{ total: number }>(`SELECT COUNT(*) AS total FROM announcements d WHERE ${scope}`, ...scopeArgs)!.total;
  const pageInfo = getPageInfo(total, parsePage(sp.page));
  const rows = queryAll<{ id: number; title: string; createdAt: string; classroomNames: string | null; authorName: string; sentCount: number }>(
    `SELECT d.id, d.title, d.created_at, k.first_name || ' ' || k.last_name AS author_name,
       CASE WHEN d.is_institution_wide = 1 THEN 'Tüm kurum' ELSE
         (SELECT group_concat(s.name, ', ') FROM announcement_classes ds JOIN classes s ON s.id = ds.class_id WHERE ds.announcement_id = d.id) END AS classroom_names,
       (SELECT COUNT(*) FROM notifications b WHERE b.announcement_id = d.id AND b.result != 'failed') AS sent_count
     FROM announcements d LEFT JOIN users k ON k.id = d.author_id
     WHERE ${scope} ORDER BY d.id DESC LIMIT ? OFFSET ?`,
    ...scopeArgs,
    pageInfo.limit,
    pageInfo.offset,
  );
  return (
    <div>
      <PageHeader
        title="Duyurular"
        trailing={
          <Link href="/announcements/new" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Yeni duyuru</span>
          </Link>
        }
      />
      {total === 0 ? (
        <Card>
          <EmptyState message="Henüz duyuru yok." icon="megaphone" action={{ label: 'İlk duyuruyu oluştur', href: '/announcements/new' }} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {rows.map((d) => (
            <ListRow
              key={d.id}
              href={`/notify/bulk?announcement=${d.id}`}
              title={d.title}
              subtitle={[d.classroomNames ?? '—', formatDateTime(d.createdAt), `${d.sentCount} bildirim`, admin ? d.authorName : null].filter(Boolean).join(' · ')}
            />
          ))}
        </Card>
      )}
      <Pagination pageInfo={pageInfo} path="/announcements" searchParams={sp} noun="duyuru" />
    </div>
  );
}
