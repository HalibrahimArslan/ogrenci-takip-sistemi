'use server';

import { redirect } from 'next/navigation';
import { queryOne, execute, withTransaction } from '../db';
import { requireUser, getInstitutionName, createSession, deleteSession, verifyPassword, hashPassword } from '../session';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { loginSchema, setupSchema, passwordChangeSchema } from '../schemas';

// Basit kaba kuvvet koruması: kullanıcı adı başına 5 hatalı denemede 5 dakika kilit (bellekte).
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

export async function completeSetup(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  if (getInstitutionName()) redirect('/login');
  const result = parseWithZod(f, { schema: setupSchema });
  if (result.status !== 'success') return result.reply();
  const { institutionName, firstName, lastName, username, password } = result.value;

  const id = withTransaction(() => {
    const r = execute(
      "INSERT INTO users (first_name, last_name, username, password_hash, role) VALUES (?, ?, ?, ?, 'admin')",
      firstName, lastName, username, hashPassword(password),
    );
    execute('INSERT INTO institution_settings (id, institution_name) VALUES (1, ?)', institutionName);
    return r.id;
  });
  await createSession(id);
  redirect('/');
}

export async function logIn(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const result = parseWithZod(f, { schema: loginSchema });
  if (result.status !== 'success') return result.reply();
  const { username, password } = result.value;
  const d = loginAttempts.get(username);
  if (d && d.lockedUntil > Date.now()) return result.reply({ formErrors: ['Çok fazla deneme. 5 dakika sonra tekrar deneyin.'] });

  const k = queryOne<{ id: number; passwordHash: string }>('SELECT id, password_hash FROM users WHERE username = ? AND is_active = 1', username);
  if (!k || !verifyPassword(password, k.passwordHash)) {
    const count = (d?.count ?? 0) + 1;
    loginAttempts.set(username, count >= 5 ? { count: 0, lockedUntil: Date.now() + 5 * 60_000 } : { count, lockedUntil: 0 });
    return result.reply({ formErrors: [count >= 5 ? 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.' : 'Kullanıcı adı veya şifre hatalı.'] });
  }
  loginAttempts.delete(username);
  await createSession(k.id);
  redirect('/');
}

export async function logOut() {
  await deleteSession();
  redirect('/login');
}

export async function changePassword(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await requireUser();
  const result = parseWithZod(f, { schema: passwordChangeSchema });
  if (result.status !== 'success') return result.reply();
  const record = queryOne<{ passwordHash: string }>('SELECT password_hash FROM users WHERE id = ?', k.id);
  const { currentPassword, newPassword } = result.value;
  if (!record || !verifyPassword(currentPassword, record.passwordHash)) return result.reply({ fieldErrors: { currentPassword: ['Mevcut şifre hatalı.'] } });
  execute('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(newPassword), k.id);
  return result.reply({ resetForm: true });
}
