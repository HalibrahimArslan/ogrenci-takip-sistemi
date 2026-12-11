'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { queryOne, execute, withTransaction } from '../db';
import { requireAdmin } from '../session';
import { schoolRenameSchema, schoolMergeSchema } from '../schemas';
import { capitalizeWords, searchKey } from '../text';

const schoolExists = (id: number) => Boolean(queryOne('SELECT id FROM schools WHERE id = ?', id));

export async function renameSchool(id: number, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: schoolRenameSchema });
  if (result.status !== 'success') return result.reply();
  if (!schoolExists(id)) return result.reply({ formErrors: ['Okul bulunamadı.'] });

  const name = capitalizeWords(result.value.name);
  const key = searchKey(name);
  // The school's own key is not a clash, so "atatürk ortaokulu" → "Atatürk Ortaokulu" is allowed.
  const clash = queryOne<{ name: string }>('SELECT name FROM schools WHERE search_key = ? AND id != ?', key, id);
  if (clash) return result.reply({ fieldErrors: { name: [`Bu ad “${clash.name}” ile aynı. Birleştirmeyi kullanın.`] } });

  execute('UPDATE schools SET name = ?, search_key = ? WHERE id = ?', name, key, id);
  revalidatePath('/', 'layout');
  return result.reply();
}

/** Moves every student (active or not) of school `id` to the chosen school, then deletes `id`. */
export async function mergeSchool(id: number, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: schoolMergeSchema });
  if (result.status !== 'success') return result.reply();
  const { targetId } = result.value;
  if (!schoolExists(id)) return result.reply({ formErrors: ['Okul bulunamadı.'] });
  if (targetId === id || !schoolExists(targetId)) return result.reply({ fieldErrors: { targetId: ['Birleştirilecek başka bir okul seçin.'] } });

  withTransaction(() => {
    execute('UPDATE students SET school_id = ? WHERE school_id = ?', targetId, id);
    execute('DELETE FROM schools WHERE id = ?', id);
  });
  revalidatePath('/', 'layout');
  await setFlash('Okullar birleştirildi.');
  redirect(`/admin/schools/${targetId}`);
}

/** Deletes a school only when no student, active or passive, points to it. */
export async function deleteSchool(id: number) {
  await requireAdmin();
  if (queryOne('SELECT id FROM students WHERE school_id = ?', id)) return;
  execute('DELETE FROM schools WHERE id = ?', id);
  revalidatePath('/', 'layout');
  await setFlash('Okul silindi.');
  redirect('/admin/schools');
}
