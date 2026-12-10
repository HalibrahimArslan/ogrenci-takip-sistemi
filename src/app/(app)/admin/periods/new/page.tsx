import { PageHeader } from '@/components/ui';
import { queryAll } from '@/lib/db';
import { requireAdmin } from '@/lib/session';
import { getActivePeriod } from '@/lib/queries';
import { addDays } from '@/lib/date';
import { RolloverWizard } from './RolloverWizard';

export const metadata = { title: 'Yeni döneme geç' };

/** Suggests the next class name: "7-A" → "8-A", "LGS-1" stays. */
function suggestName(name: string) {
  const m = name.match(/^(\d+)(.*)$/);
  return m ? `${Number(m[1]) + 1}${m[2]}` : name;
}

export default async function NewPeriodPage() {
  await requireAdmin();
  const current = getActivePeriod();
  const classrooms = queryAll<{ id: number; name: string; teacher: string | null }>(
    `SELECT s.id, s.name, k.first_name || ' ' || k.last_name AS teacher FROM classes s LEFT JOIN users k ON k.id = s.homeroom_teacher_id
     WHERE s.period_id = ? ORDER BY s.name`,
    current.id,
  );
  const students = queryAll<{ id: number; firstName: string; lastName: string; classroomId: number; studentNumber: string }>(
    `SELECT o.id, o.first_name, o.last_name, o.class_id, o.student_number FROM students o JOIN classes s ON s.id = o.class_id
     WHERE s.period_id = ? AND o.is_active = 1 ORDER BY CAST(o.student_number AS INTEGER), o.first_name`,
    current.id,
  );
  const start = addDays(current.endDate, 1);
  return (
    <div>
      <PageHeader title="Yeni döneme geç" subtitle={`Aktif dönem: ${current.name}`} backHref="/admin/periods" />
      <RolloverWizard
        currentName={current.name}
        suggestedStart={start}
        suggestedEnd={addDays(start, 364)}
        classrooms={classrooms.map((c) => ({ id: c.id, name: c.name, teacher: c.teacher, suggestedName: suggestName(c.name) }))}
        students={students.map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}`, classroomId: s.classroomId, number: s.studentNumber }))}
      />
    </div>
  );
}
