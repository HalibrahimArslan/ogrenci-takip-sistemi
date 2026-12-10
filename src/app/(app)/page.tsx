import Link from 'next/link';
import type { ReactNode } from 'react';
import { Section, EmptyState, Card, Badge, Icon, ListRow, type IconName } from '@/components/ui';
import { requireUser, getInstitutionName } from '@/lib/session';
import { getActivePeriod, listLessonLogs, listAbsentStudents, getDailySummary, listAuthorizedClassrooms, type ClassroomSummary } from '@/lib/queries';
import { getToday, getGreeting, formatLongDate } from '@/lib/date';

export default async function HomePage() {
  const k = await requireUser();
  const admin = k.role === 'admin';
  const date = getToday();
  const classrooms = listAuthorizedClassrooms(k);
  const summaries = getDailySummary(date, classrooms);
  const absentStudents = listAbsentStudents(date, admin ? undefined : classrooms.map((s) => s.id));
  const listSubjects = listLessonLogs(admin ? undefined : k.id).filter((d) => d.date === date);
  const pendingClassrooms = summaries.filter((o) => !o.isRecorded && o.classroom.studentCount > 0);
  const pendingNotifications = summaries.reduce((t, o) => t + o.pendingNotificationCount, 0);
  const classroomsWithStudents = summaries.filter((o) => o.classroom.studentCount > 0).length;
  // Classes still waiting for attendance come first, so the admin's next job is at the top.
  const sortedSummaries = [...summaries].sort((a, b) => Number(a.isRecorded) - Number(b.isRecorded));
  const firstPendingClass = summaries.find((o) => o.pendingNotificationCount > 0)?.classroom.id;

  return (
    <>
      <div className="mb-4 md:mb-6">
        <p className="text-sm text-muted">
          <span className="md:hidden">{getInstitutionName()} · </span>
          {formatLongDate(date)} · {getActivePeriod().name}
        </p>
        <h1 className="text-2xl/8 font-bold md:text-[1.75rem]/9">{`${getGreeting()}, ${k.firstName}`}</h1>
      </div>

      {admin ? (
        <Card className="grid grid-cols-1 divide-y divide-divider sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <SummaryItem
            label="Yoklama"
            value={classroomsWithStudents - pendingClassrooms.length}
            total={`/ ${classroomsWithStudents} sınıf alındı`}
            state={pendingClassrooms.length ? 'attention' : 'ok'}
            action={pendingClassrooms.length ? { label: `${pendingClassrooms.length} sınıf bekliyor`, href: '#sinif-yoklamalari' } : undefined}
          />
          <SummaryItem label="Bugün devamsız" value={absentStudents.length} total="öğrenci" state={absentStudents.length ? 'alert' : 'ok'} />
          <SummaryItem
            label="Veli bildirimi"
            value={pendingNotifications}
            total="pending"
            state={pendingNotifications ? 'attention' : 'ok'}
            action={pendingNotifications ? { label: 'Bildirim gönder', href: `/notify/absence?class=${firstPendingClass}&date=${date}` } : undefined}
          />
        </Card>
      ) : null}

      {/* Wide screens: attendance on the left, today's absentees and lessons on the right. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-8">
      <section id="sinif-yoklamalari" aria-label={admin ? 'Sınıfların yoklaması' : 'Yoklama'} className="scroll-mt-24">
      <Section title={admin ? 'Sınıfların yoklaması' : 'Yoklama'} />
      {summaries.length === 0 ? (
        <Card>
          <EmptyState
            message={admin ? 'Henüz sınıf eklenmedi.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            action={admin ? { label: 'Sınıf ekle', href: '/admin/classes' } : undefined}
          />
        </Card>
      ) : admin ? (
        <Card className="overflow-hidden">
          {sortedSummaries.map((o) => (
            <ListRow
              key={o.classroom.id}
              href={`/attendance/${o.classroom.id}?date=${date}`}
              title={o.classroom.name}
              subtitle={`${o.classroom.teacherName ?? 'Sınıf öğretmeni yok'} · ${o.classroom.studentCount} öğrenci`}
              trailing={
                o.isRecorded ? (
                  <AttendanceBadge summary={o} />
                ) : (
                  <Link href={`/attendance/${o.classroom.id}?date=${date}`} className="btn-secondary min-h-10 px-3 text-sm">
                    Yoklama al
                  </Link>
                )
              }
            />
          ))}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {summaries.map((o) => (
            <Card key={o.classroom.id} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{o.classroom.name} yoklaması</h3>
                <AttendanceBadge summary={o} />
              </div>
              <p className="text-sm text-muted">{o.classroom.studentCount} öğrenci · Sınıf öğretmenisiniz</p>
              <Link href={`/attendance/${o.classroom.id}?date=${date}`} className={o.isRecorded ? 'btn-secondary' : 'btn-primary'}>
                {o.isRecorded ? 'Yoklamayı düzenle' : 'Yoklama al'}
              </Link>
              {o.pendingNotificationCount > 0 ? (
                <Link href={`/notify/absence?class=${o.classroom.id}&date=${date}`} className="btn-text">
                  {o.pendingNotificationCount} öğrencinin velisine bildirim gönder
                </Link>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      </section>

      <div className="mt-6 space-y-4">
        <Panel title="Bugün gelmeyenler" count={absentStudents.length}>
          {absentStudents.length === 0 ? (
            <PanelEmpty icon="users">Bugün devamsız öğrenci yok.</PanelEmpty>
          ) : (
            absentStudents.map((g) => (
              <ListRow
                key={g.id}
                href={`/students/${g.id}`}
                title={`${g.firstName} ${g.lastName}`}
                subtitle={g.classroomName}
                trailing={
                  g.notificationCount > 0 ? (
                    <Badge tone="success">Bildirildi</Badge>
                  ) : (
                    <Link href={`/notify/absence?class=${g.classroomId}&date=${date}`} className="rounded-full">
                      <Badge tone="warning">Bildirim bekliyor</Badge>
                    </Link>
                  )
                }
              />
            ))
          )}
        </Panel>

        <Panel
          title={admin ? 'Bugün girilen dersler' : 'Bugünkü ders kayıtlarım'}
          count={listSubjects.length}
          action={
            <Link href="/lessons/new" className="btn-text min-h-9 text-sm">
              <Icon name="plus" className="size-4" />
              Ders kaydı
            </Link>
          }
        >
          {listSubjects.length === 0 ? (
            <PanelEmpty icon="book">Bugün girilmiş ders kaydı yok.</PanelEmpty>
          ) : (
            listSubjects.map((d) => (
              <ListRow key={d.id} href={`/lessons/${d.id}`} title={`${d.subjectName} · ${d.classroomName}`} subtitle={`${d.lessonNumber}. ders · ${d.topic}`} />
            ))
          )}
        </Panel>
      </div>
      </div>
    </>
  );
}

const STATE_DOT = { ok: 'bg-present', attention: 'bg-late', alert: 'bg-absent' } as const;

/** One cell of the admin's "today" strip: a count, its context and, when there is work, the next step. */
function SummaryItem({
  label,
  value,
  total,
  state,
  action,
}: {
  label: string;
  value: number;
  total: string;
  state: keyof typeof STATE_DOT;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 sm:block sm:px-5 sm:py-4">
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-muted">
          <span aria-hidden="true" className={`size-2 rounded-full ${STATE_DOT[state]}`} />
          {label}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-2xl/8 font-bold text-ink tabular-nums">{value}</span>
          <span className="text-sm text-muted">{total}</span>
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn-text -mx-2 min-h-9 shrink-0 text-sm sm:mt-1">
          {action.label}
          <Icon name="chevronRight" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

/** Side-column card with its heading inside, so empty states stay anchored instead of floating. */
function Panel({ title, count, action, children }: { title: string; count: number; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex min-h-12 items-center justify-between gap-2 border-b border-divider pr-2 pl-4">
        <h2 className="text-base font-semibold text-ink">
          {title}
          {count ? <span className="ml-1.5 font-normal text-muted tabular-nums">{count}</span> : null}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

function PanelEmpty({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 px-4 py-4 text-sm text-muted">
      <Icon name={icon} className="size-4 shrink-0" />
      {children}
    </p>
  );
}

function AttendanceBadge({ summary: o }: { summary: ClassroomSummary }) {
  if (!o.isRecorded) return <Badge tone="warning">Alınmadı</Badge>;
  return <Badge tone="success">{o.absenceCount ? `Alındı · ${o.absenceCount} devamsız` : 'Alındı'}</Badge>;
}
