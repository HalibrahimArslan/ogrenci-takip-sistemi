# Türkçe → English sözlüğü

Kod, dosya, URL ve veritabanı adlarında İngilizce kullanılır. Kullanıcıya gösterilen etiketler, doğrulama mesajları, bildirim metinleri ve Türkçe yorumlar Türkçe kalır. SQL adları `snake_case`, TypeScript fonksiyon ve değişkenleri `camelCase`, tipleri `PascalCase` olur. TypeScript'te `class` anahtar sözcüğü nedeniyle sınıf varlıkları `classroom` / `classrooms` olarak adlandırılır; SQL tablosu `classes` olur. `period` yalnızca okul dönemi anlamındadır; ders saati `lessonNumber` / `lesson_number` olur.

## Tablolar

| Türkçe | English |
| --- | --- |
| bildirimler | notifications |
| ders_kayitlari | lesson_logs |
| dersler | subjects |
| donemler | periods |
| duyuru_siniflari | announcement_classes |
| duyurular | announcements |
| kullanicilar | users |
| kurum_ayarlari | institution_settings |
| ogrenci_veli | student_guardians |
| ogrenciler | students |
| oturumlar | sessions |
| sinif_kayitlari | enrollments |
| siniflar | classes |
| veliler | guardians |
| yoklamalar | attendance_records |

## Sütunlar

| Türkçe | English | Kullanım |
| --- | --- | --- |
| id | id | Birincil anahtar |
| ad | name | Genel ad; kişilerde `first_name` |
| soyad | last_name | Kişi soyadı |
| kullanici_adi | username | Giriş adı |
| sifre_hash | password_hash | Parola özeti |
| rol | role | Kullanıcı rolü |
| aktif | is_active | Etkinlik bayrağı |
| okul_no | student_number | Öğrenci numarası |
| tc | national_id | Ulusal kimlik numarası |
| okul | school_id → schools | Öğrencinin okulu (ayrı tablo; göç 4) |
| adres | address | Adres |
| anne_baba_durumu | parent_status | Ebeveyn durumu |
| sinif_id | class_id | Sınıf ilişkisi |
| donem_id | period_id | Dönem ilişkisi |
| baslangic | start_date | Başlangıç tarihi |
| bitis | end_date | Bitiş tarihi; oturumlarda `expires_at` |
| durum | status | Durum / saklanan enum |
| olusturma | created_at | Oluşturulma zamanı |
| tarih | date | Tarih; bildirim gönderiminde `sent_at` |
| kayit_zamani | recorded_at | Kaydın alınma zamanı |
| alan_kullanici_id | recorded_by | Kaydı alan kullanıcı |
| sinif_ogretmeni_id | homeroom_teacher_id | Sınıf öğretmeni |
| kopya_kaynagi_id | copied_from_id | Kopyalanan sınıf kaynağı |
| ders_id | subject_id | Ders ilişkisi |
| ogretmen_id | teacher_id | Öğretmen ilişkisi |
| ders_saati | lesson_number | Gün içindeki ders saati numarası |
| konu | topic | İşlenen konu |
| aciklama | notes | Açıklama / notlar |
| odev | homework | Ödev |
| yazar_id | author_id | Duyuru yazarı |
| baslik | title | Duyuru başlığı |
| icerik | body | Duyuru içeriği |
| tum_kurum | is_institution_wide | Tüm kuruma yönelik mi |
| gonderen_id | sender_id | Bildirimi gönderen kullanıcı |
| telefon | phone | Telefon numarası |
| metin | message | Bildirim metni |
| tur | type | Bildirim türü |
| kanal | channel | Gönderim kanalı |
| ilgili_tarih | related_date | Bildirimin ilgili olduğu tarih |
| sonuc | result | Gönderim sonucu |
| hata | error | Hata açıklaması |
| sms_alsin | receives_sms | SMS alabilme tercihi |
| yakinlik | relationship | Veli-öğrenci ilişkisi |
| kurum_adi | institution_name | Kurum adı |
| ayrilma_nedeni | leave_reason | Kayıt kapanma nedeni |
| veli_id | guardian_id | Veli ilişkisi |
| ogrenci_id | student_id | Öğrenci ilişkisi |
| duyuru_id | announcement_id | Duyuru ilişkisi |
| kullanici_id | user_id | Kullanıcı ilişkisi |
| token | token | Oturum belirteci |

## Saklanan değerler

Veritabanında ve kod içindeki enum değerlerinde İngilizce kullanılır. Türkçe karşılıklar ekranda merkezi etiket haritalarıyla gösterilir (`labels.ts`).

| Alan | Türkçe değer | English değer |
| --- | --- | --- |
| `users.role` | yonetici | admin |
| `users.role` | ogretmen | teacher |
| `periods.status` | aktif | active |
| `periods.status` | arsiv | archived |
| `attendance_records.status` | G (Geldi) | present |
| `attendance_records.status` | Y (Gelmedi) | absent |
| `attendance_records.status` | GK (Geç kaldı) | late |
| `attendance_records.status` | I (İzinli) | excused |
| `notifications.type` | devamsizlik | absence |
| `notifications.type` | duyuru | announcement |
| `notifications.type` | odev | homework |
| `notifications.channel` | whatsapp | whatsapp |
| `notifications.channel` | sms | sms |
| `notifications.result` | gonderildi | sent |
| `notifications.result` | acildi | opened |
| `notifications.result` | hata | failed |
| `enrollments.leave_reason` | aktarildi | transferred |
| `enrollments.leave_reason` | ayrildi | left |
| `enrollments.leave_reason` | sinif_degisti | class_changed |
| `student_guardians.relationship` | Anne | mother |
| `student_guardians.relationship` | Baba | father |
| `student_guardians.relationship` | Vasi | legal_guardian |
| `student_guardians.relationship` | Diğer | other |
| `students.parent_status` | Birlikte | together |
| `students.parent_status` | Ayrı / Boşanmış | separated |
| `students.parent_status` | Anne vefat | mother_deceased |
| `students.parent_status` | Baba vefat | father_deceased |
| `students.parent_status` | İkisi de vefat | both_deceased |

Bildirim sonucu için mevcut kodda kullanılan ek değerler de taşınırken aynı kurala göre çevrilir: `bekliyor` → `pending`, `basarisiz` → `failed`. Kanal değerleri aynen kalır.

## Tipler ve sabitler

| Türkçe | English |
| --- | --- |
| Rol | UserRole |
| Durum | AttendanceStatus |
| DURUMLAR | ATTENDANCE_STATUSES |
| DURUM_BILGI | ATTENDANCE_LABELS |
| Kullanici | User |
| Sinif | Classroom |
| Ogrenci | Student |
| Veli | Guardian |
| Ders | Subject |
| DersKaydi | LessonLog |
| Donem | Period |
| SinifOzeti | ClassroomSummary |
| Alici | Recipient |
| OgrenciDurumuFiltre | StudentStatusFilter |
| OgrenciDurumuSatiri | StudentStatusRow |
| OgrenciDurumuSatiri.oran alanı | attendanceRate |
| Esik | AbsenceThreshold |
| Siralama | SortOrder |
| Filtre | Filters |
| DurumSatiri | StatusRow |
| Parametreler | QueryParameters |
| GonderimRaporu | DeliveryReport |
| GonderimSonucu | DeliveryResult |
| SablonTuru | TemplateType |
| Tur | NotificationType |
| ANNE_BABA_DURUMLARI | PARENT_STATUSES |
| YAKINLIKLAR | RELATIONSHIPS |
| ORNEK_DERSLER | SAMPLE_SUBJECTS |
| DEVAMSIZLIK_SABLONU | ABSENCE_TEMPLATE |

## Fonksiyonlar

### Veritabanı (`src/lib/db.ts`)

| Türkçe | English |
| --- | --- |
| GOCLER | MIGRATIONS |
| gocUygula | applyMigrations |
| islem | withTransaction |
| hepsi | queryAll |
| bir | queryOne |
| calistir | execute |

### Sorgular (`src/lib/queries.ts`)

| Türkçe | English |
| --- | --- |
| yer | placeholders |
| aktifDonem | getActivePeriod |
| donemler | listPeriods |
| aktifSinifMi | isClassroomActive |
| siniflar | listClassrooms |
| yetkiliSiniflar | listAuthorizedClassrooms |
| sinifaYetkili | canAccessClassroom |
| sinifOgrencileri | listClassroomStudents |
| ogrenci | getStudent |
| ogrenciVelileri | listStudentGuardians |
| yoklama | getAttendance |
| gunOzeti | getDailySummary |
| gelmeyenler | listAbsentStudents |
| devamsizlikSayilari | getAbsenceCounts |
| dersler | listSubjects |
| dersKayitlari | listLessonLogs |
| sinifVelileri | listClassroomGuardians |
| kullanicilar | listUsers |
| donem | getPeriod |
| ogrenciDurumlari | listStudentStatuses |

### Server Actions (`src/lib/actions/*`)

| Türkçe | English |
| --- | --- |
| sinifKaydet | saveClassroom |
| sinifSil | deleteClassroom |
| dersEkle | addSubject |
| ornekDersleriEkle | addSampleSubjects |
| dersTanimSil | deleteSubject |
| kullaniciKaydet | saveUser |
| kurumAdiKaydet | saveInstitutionName |
| yoklamaKaydet | saveAttendance |
| devamsizWhatsapp | sendAbsenceWhatsApp |
| topluWhatsapp | sendBulkWhatsApp |
| smsAcildiKaydet | recordSmsOpened |
| kaydet | saveNotification |
| dersKaydet | saveLessonLog |
| dersSil | deleteLessonLog |
| donemGuncelle | updatePeriod |
| yeniDonemeGec | rollOverToNewPeriod |
| kurulumYap | completeSetup |
| girisYap | logIn |
| cikisYap | logOut |
| sifreDegistir | changePassword |
| ogrenciKaydet | saveStudent |
| ogrenciAktiflik | setStudentActive |
| veliKaydet | saveGuardian |
| veliKaldir | removeGuardian |
| duyuruKaydet | saveAnnouncement |

### Diğer `src/lib` fonksiyonları

| Türkçe | English |
| --- | --- |
| bugun | getToday |
| gecerliTarih | isValidDate |
| gunEkle | addDays |
| uzunTarih | formatLongDate |
| kisaTarih | formatShortDate |
| tarihSaat | formatDateTime |
| selamla | getGreeting |
| coz | parseDate |
| iki | padTwoDigits |
| sifreHash | hashPassword |
| sifreDogru | verifyPassword |
| kurumAdi | getInstitutionName |
| oturumAc | createSession |
| oturumKapat | deleteSession |
| mevcutKullanici | getCurrentUser |
| kullaniciGerekli | requireUser |
| yoneticiGerekli | requireAdmin |
| adHatasi | getNameError |
| tcGecerliMi | isValidNationalId |
| tcHatasi | getNationalIdError |
| sadeceRakam | digitsOnly |
| telefonHatasi | getPhoneError |
| telefonBicim | formatPhone |
| maskeTc | maskNationalId |
| maskeAdres | maskAddress |
| whatsappAcik | isWhatsAppEnabled |
| sablonGonder | sendTemplate |
| tekSatir | toSingleLine |
| devamsizlikMetni | buildAbsenceMessage |
| topluKaynak | getBulkNotificationSource |
| smsBaglantisi | createSmsLink |
| uluslararasi | toInternationalPhone |
| smsUzunluk | getSmsLength |
| smsOzet | summarizeSms |
| sablonDoldur | fillTemplate |

### Öğrenci durum ekranı (`studentStatusData.ts`)

| Türkçe | English |
| --- | --- |
| filtreCoz | parseFilters |
| devamOrani | calculateAttendanceRate |
| durumListesi | listStatusRows |
| sorguMetni | buildQueryString |
| dosyaAdi | makeFileName |
| tek | getSingleParameter |
| secenek | selectOption |
| harf | compareTurkishText |
| SIRALAYICILAR | SORT_COMPARATORS |

## Şema adları

| Türkçe | English |
| --- | --- |
| sinifSemasi | classroomSchema |
| dersTanimSemasi | subjectSchema |
| girisSemasi | loginSchema |
| kurulumSemasi | setupSchema |
| sifreDegistirmeSemasi | passwordChangeSchema |
| duyuruSemasi | announcementSchema |
| veliSemasi | guardianSchema |
| kurumAdiSemasi | institutionNameSchema |
| dersKaydiSemasi | lessonLogSchema |
| donemSemasi | periodSchema |
| donemGecisSemasi | periodRolloverSchema |
| ogrenciSemasi | studentSchema |
| kullaniciSemasi | userSchema |
| yoklamaSemasi | attendanceSchema |
| adAlani | nameField |
| kurumAdiAlani | institutionNameField |
| kadiAlani | usernameField |
| sifreAlani | passwordField |
| telefonAlani | phoneField |
| istegeBagliTelefonAlani | optionalPhoneField |

## Form alanları

| Türkçe alanı (`name`) | English alanı | Kullanıldığı form |
| --- | --- | --- |
| ad | firstName | Kişi formları; sınıf ve ders şemalarında `name` |
| soyad | lastName | Öğrenci, veli, kullanıcı, kurulum |
| kadi | username | Giriş, kurulum, kullanıcı |
| sifre | password | Giriş, kurulum, kullanıcı |
| sifre2 | passwordConfirmation | Kurulum |
| eski | currentPassword | Parola değiştirme |
| yeni | newPassword | Parola değiştirme |
| tekrar | passwordConfirmation | Parola değiştirme |
| kurum | institutionName | Kurulum ve kurum adı |
| telefon | phone | Veli ve kullanıcı |
| rol | role | Kullanıcı |
| aktif | isActive | Kullanıcı |
| okul_no | studentNumber | Öğrenci |
| tc | nationalId | Öğrenci |
| okul | schoolId / newSchool | Öğrenci (combobox: var olan okulun id'si ya da yeni okul adı) |
| sinif_id | classId | Öğrenci, ders kaydı |
| adres | address | Öğrenci |
| anne_baba_durumu | parentStatus | Öğrenci |
| yakinlik | relationship | Veli |
| sms | receivesSms | Veli |
| bagla | linkGuardian | Veli bağlantı onayı |
| baslik | title | Duyuru |
| icerik | body | Duyuru |
| hedef | classroomIds | Duyuru hedefleri |
| tarih | date | Ders kaydı |
| ders_id | subjectId | Ders kaydı |
| ders_saati | lessonNumber | Ders kaydı |
| konu | topic | Ders kaydı |
| aciklama | notes | Ders kaydı |
| odev | homework | Ders kaydı |
| odev_bildir | notifyHomework | Ders kaydı |
| baslangic | startDate | Dönem |
| bitis | endDate | Dönem |
| kopya | copyClassroomIds | Dönem geçişi |
| ayril | leavingStudentIds | Dönem geçişi |
| onay | confirmed | Dönem geçişi |
| `durum-${ogrenciId}` | `status-${studentId}` | Yoklama satırı |
| veli | guardianIds | Devamsızlık bildirimi |
| sablon | template | Devamsızlık bildirimi |

Form, şema ve `FormData` anahtarları aynı İngilizce adı kullanır. Yerel state ve API nesnelerindeki anahtarlar da çevrilir; arayüz metinleri Türkçe kalır.

## URL sorgu parametreleri

| Türkçe parametre | English parametre | Anlam |
| --- | --- | --- |
| sinif | class | Sınıf kimliği |
| donem | period | Dönem kimliği |
| durum | status | Öğrenci / kayıt durumu |
| esik | threshold | Devamsızlık eşiği |
| sirala | sort | Sıralama ölçütü |
| q | q | Arama metni |
| duzenle | edit | Düzenlenecek kayıt kimliği |
| hata | error | Hata türü |
| veli | guardian | Veli kimliği |
| tarih | date | Tarih |
| sablon | template | Bildirim şablonu |
| yeni | new | Yeni kayıt işareti (`1`) |
| yoklama | attendance | İşlem sonucu alanı |
| gecis | rollover | Dönem geçişi sonucu alanı |
| duyuru | announcement | Duyuru kimliği |

Sorgu değerleri de İngilizce olur. Örnekler: öğrenci durumu `aktif` → `active`, `pasif` → `inactive`, `hepsi` → `all`; sıralama `ad` → `name`, `sinif` → `class`, `oran` → `rate`, `gelmedi` → `absences`; eşik `oran90` → `under_90`. İşlem sonuçları `yoklama=kaydedildi` → `attendance=saved`, `gecis=tamam` → `rollover=done`. Sayfa metinleri ve URL yollarının dil kararları ilgili ekran / rota planında tutulur.
