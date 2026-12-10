import Link from 'next/link';
import { Notice, EmptyState, Card, Badge, PageHeader } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { telefonBicim } from '@/lib/validation';
import { yoneticiGerekli } from '@/lib/session';
import { sonucMetni } from '@/lib/sms';
import { tarihSaat } from '@/lib/date';

export const metadata = { title: 'Bildirim geçmişi' };

const TURLER = { devamsizlik: 'Devamsızlık', duyuru: 'Duyuru', odev: 'Ödev' } as const;
type Tur = keyof typeof TURLER;

export default async function NotificationHistoryPage({ searchParams }: PageProps<'/admin/notifications'>) {
  await yoneticiGerekli();
  const sp = await searchParams;
  const tur = (Object.keys(TURLER) as Tur[]).find((t) => t === sp.tur);
  const liste = hepsi<{ id: number; tarih: string; tur: Tur; kanal: string; sonuc: string; hata: string | null; metin: string; telefon: string; veli: string | null; ogrenci: string | null; gonderen: string | null }>(
    `SELECT b.id, b.tarih, b.tur, b.kanal, b.sonuc, b.hata, b.metin, b.telefon,
       v.ad || ' ' || v.soyad AS veli, o.ad || ' ' || o.soyad AS ogrenci, k.ad || ' ' || k.soyad AS gonderen
     FROM bildirimler b LEFT JOIN veliler v ON v.id = b.veli_id LEFT JOIN ogrenciler o ON o.id = b.ogrenci_id
     LEFT JOIN kullanicilar k ON k.id = b.gonderen_id
     ${tur ? 'WHERE b.tur = ?' : ''} ORDER BY b.id DESC LIMIT 300`,
    ...(tur ? [tur] : []),
  );
  return (
    <div>
      <PageHeader title="Bildirim geçmişi" subtitle="Son 300 kayıt" backHref="/admin" />
      <div className="mb-3">
        <Notice>SMS ile açılan mesajların veliye ulaşıp ulaşmadığı bilinemez; yalnızca mesajın açıldığı kaydedilir. WhatsApp ile gidenlerde gönderimin kabul edildiği görünür.</Notice>
      </div>
      <nav className="mb-3 flex flex-wrap gap-2" aria-label="Tür">
        {[{ k: undefined, ad: 'Tümü' }, ...(Object.keys(TURLER) as Tur[]).map((k) => ({ k, ad: TURLER[k] }))].map((x) => (
          <Link key={x.ad} href={x.k ? `?tur=${x.k}` : '?'} className={`chip ${tur === x.k ? 'border-primary bg-primary text-white' : ''}`}>
            {x.ad}
          </Link>
        ))}
      </nav>
      {liste.length === 0 ? (
        <EmptyState message="Henüz bildirim kaydı yok." icon="message" />
      ) : (
        <Card className="overflow-hidden">
          {liste.map((b) => (
            <details key={b.id} className="border-b border-divider px-4 py-3 last:border-b-0">
              <summary className="flex cursor-pointer list-none flex-col gap-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {b.veli ?? telefonBicim(b.telefon)}
                    {b.ogrenci ? ` · ${b.ogrenci}` : ''}
                  </span>
                  <Badge tone={b.tur === 'devamsizlik' ? 'danger' : 'info'}>{TURLER[b.tur]}</Badge>
                </span>
                <span className="text-xs text-muted">
                  {tarihSaat(b.tarih)} · {b.gonderen ?? '—'} · {b.kanal === 'whatsapp' ? 'WhatsApp' : 'SMS'} · {sonucMetni[b.sonuc] ?? b.sonuc}
                </span>
              </summary>
              <p className="mt-2 text-sm">{b.metin}</p>
              {b.hata ? <p className="mt-1 text-xs text-absent">{b.hata}</p> : null}
            </details>
          ))}
        </Card>
      )}
    </div>
  );
}
