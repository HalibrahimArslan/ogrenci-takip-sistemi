'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { execute, withTransaction } from '../db';
import { requireUser } from '../session';
import { getActivePeriod, listAuthorizedClassrooms } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { announcementSchema } from '../schemas';

export async function saveAnnouncement(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await requireUser();
  const result = parseWithZod(f, { schema: announcementSchema });
  if (result.status !== 'success') return result.reply();
  const { title, body, classroomIds: classroomIds } = result.value;
  const isInstitutionWide = k.role === 'admin' && classroomIds.includes('all');
  const authorizedClassrooms = new Set(listAuthorizedClassrooms(k).map((s) => s.id));
  const listClassrooms = classroomIds.map(Number).filter((id) => authorizedClassrooms.has(id));

  if (!isInstitutionWide && listClassrooms.length === 0) return result.reply({ fieldErrors: { classroomIds: ['En az bir sınıf seçin.'] } });

  const id = withTransaction(() => {
    const r = execute(
      'INSERT INTO announcements (author_id, title, body, is_institution_wide, period_id) VALUES (?, ?, ?, ?, ?)',
      k.id, title, body, isInstitutionWide ? 1 : 0, getActivePeriod().id,
    );
    if (!isInstitutionWide) for (const s of listClassrooms) execute('INSERT INTO announcement_classes (announcement_id, class_id) VALUES (?, ?)', r.id, s);
    return r.id;
  });
  revalidatePath('/', 'layout');
  await setFlash('Duyuru kaydedildi. Şimdi velilere gönderebilirsiniz.');
  redirect(`/notify/bulk?announcement=${id}`);
}
