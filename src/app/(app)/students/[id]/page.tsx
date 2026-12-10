import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MaskedValue } from '@/components/MaskedValue';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Section, Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { queryAll } from '@/lib/db';
import { maskAddress, maskNationalId, formatPhone } from '@/lib/validation';
import { setStudentActive } from '@/lib/actions/student';
import { requireUser } from '@/lib/session';
import { getAbsenceCounts, student, listStudentGuardians, canAccessClassroom } from '@/lib/queries';
import { toInternationalPhone } from '@/lib/sms';
import { formatShortDate } from '@/lib/date';
import { ATTENDANCE_STATUSES, type AttendanceStatus } from '@/lib/types';
import { ATTENDANCE_LABELS } from '@/lib/labels';

export default async function StudentDetailPage({ params }: PageProps<'/students/[id]'>) {
  const k = await requireUser();
  const o = student(Number((await params).id));
  // Yönetici her öğrenciyi (arşivdekiler dahil) görür; öğretmen yalnızca aktif dönemdeki kendi sınıfını.
  if (!o || (k.role !== 'admin' && !canAccessClassroom(k, o.classroomId))) notFound();
  const admin = k.role === 'admin';
  const guardians = listStudentGuardians(o.id);
  const counts = getAbsenceCounts(o.id);
  const recentAbsences = queryAll<{ date: string; status: AttendanceStatus }>(
    "SELECT date, status FROM attendance_records WHERE student_id = ? AND status != 'present' ORDER BY date DESC LIMIT 10",
    o.id,
  );
  const color: Record<AttendanceStatus, string> = { present: 'text-present', absent: 'text-absent', late: 'text-late', excused: 'text-excused' };

  return (
    <>
      <PageHeader
        title={`${o.firstName} ${o.lastName}`}
        subtitle={
          <span className="flex items-center gap-2">
            {o.classroomName} · Öğrenci no {o.studentNumber} {!o.isActive ? <Badge tone="danger">Pasif</Badge> : null}
          </span>
        }
        backHref="/students"
        trailing={
          admin ? (
            <Link href={`/students/${o.id}/edit`} className="btn-text">
              Düzenle
            </Link>
          ) : undefined
        }
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-8">
      <div>
      <Card className="divide-y divide-divider px-4 py-1">
        {admin ? (
          <div className="py-2.5">
            <div className="text-xs text-muted">TC kimlik no</div>
            <MaskedValue masked={maskNationalId(o.nationalId)} revealed={o.nationalId} />
          </div>
        ) : null}
        <div className="py-3">
          <div className="text-xs text-muted">Gittiği okul</div>
          <div className="font-medium">{o.schoolName || '—'}</div>
        </div>
        {admin ? (
          <>
            <div className="py-3">
              <div className="text-xs text-muted">Anne-baba durumu</div>
              <div className="font-medium">{o.parentStatus}</div>
            </div>
            <div className="py-2.5">
              <div className="text-xs text-muted">Adres</div>
              <MaskedValue masked={maskAddress(o.address)} revealed={o.address} seconds={30} />
            </div>
          </>
        ) : null}
      </Card>

      <Section
        title="Veliler"
        trailing={
          admin ? (
            <Link href={`/students/${o.id}/guardian`} className="btn-text">
              + Veli ekle
            </Link>
          ) : undefined
        }
      />
      {guardians.length === 0 ? (
        <p className="text-sm text-muted">Kayıtlı veli yok.</p>
      ) : (
        <Card className="overflow-hidden">
          {guardians.map((v) => (
            <ListRow
              key={v.id}
              href={admin ? `/students/${o.id}/guardian?guardian=${v.id}` : undefined}
              title={`${v.firstName} ${v.lastName} · ${v.relationship}`}
              subtitle={`${formatPhone(v.phone)} · ${v.receivesSms ? 'Bildirim alır' : 'Bildirim almaz'}`}
              trailing={
                <>
                  <a href={`tel:${toInternationalPhone(v.phone)}`} aria-label={`${v.firstName} ara`} className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-soft">
                    <Icon name="phone" />
                  </a>
                  <a href={`sms:${toInternationalPhone(v.phone)}`} aria-label={`${v.firstName} mesaj`} className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-soft">
                    <Icon name="message" />
                  </a>
                </>
              }
            />
          ))}
        </Card>
      )}

      </div>

      <aside aria-label="Devamsızlık" className="lg:sticky lg:top-8 lg:-mt-6">
      <Section title="Devamsızlık" />
      <div className="grid grid-cols-4 gap-2">
        {ATTENDANCE_STATUSES.map((d) => (
          <Card key={d} className="p-3 text-center">
            <div className={`text-2xl font-bold tabular-nums ${color[d]}`}>{counts[d]}</div>
            <div className="text-xs text-muted">{ATTENDANCE_LABELS[d].label}</div>
          </Card>
        ))}
      </div>
      {counts.absent >= 10 ? (
        <div className="mt-2">
          <Badge tone="danger">{counts.absent} gün devamsız</Badge>
        </div>
      ) : null}
      {recentAbsences.length ? (
        <Card className="mt-3 overflow-hidden">
          {recentAbsences.map((s) => (
            <ListRow key={s.date} title={formatShortDate(s.date)} trailing={<Badge tone={s.status === 'absent' ? 'danger' : s.status === 'late' ? 'warning' : 'info'}>{ATTENDANCE_LABELS[s.status].label}</Badge>} />
          ))}
        </Card>
      ) : null}

      {admin ? (
        <div className="mt-8">
          <ConfirmButton
            action={setStudentActive.bind(null, o.id)}
            question={o.isActive ? `${o.firstName} ${o.lastName} listelerden ve yoklamadan çıkarılacak. Kayıt silinmez. Devam edilsin mi?` : 'Öğrenci yeniden aktif edilsin mi?'}
            className={o.isActive ? 'btn-danger w-full sm:w-auto' : 'btn-secondary w-full sm:w-auto'}
          >
            {o.isActive ? 'Öğrenciyi pasife al' : 'Öğrenciyi yeniden aktif et'}
          </ConfirmButton>
        </div>
      ) : null}
      </aside>
      </div>
    </>
  );
}
