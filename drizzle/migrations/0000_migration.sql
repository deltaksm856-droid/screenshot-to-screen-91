-- ===== Enums =====
create type public.batch_status as enum ('menunggu','sesuai','lanjutan','tidak_sesuai');
create type public.indicator_result as enum ('belum','sesuai','meragukan','tidak');
create type public.audit_activity as enum ('registrasi','pemeriksaan','pengesahan','blockchain','perubahan');

-- ===== Profiles =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 100),
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles readable by signed-in users" on public.profiles for select to authenticated using (true);
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''), nullif(trim(new.raw_user_meta_data->>'full_name'),''), split_part(new.email,'@',1), 'Pengguna'), 100));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.current_actor() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select display_name from public.profiles where id = auth.uid()), 'Sistem (SIMULASI)')
$$;

-- ===== Batches =====
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text not null unique check (batch_code ~ '^[A-Za-z0-9-]{3,30}$'),
  product_name text not null check (char_length(product_name) between 2 and 100),
  variety text not null check (char_length(variety) between 2 and 60),
  producer text not null check (char_length(producer) between 2 and 100),
  origin text not null check (char_length(origin) between 2 and 150),
  harvest_date date not null,
  registration_date date not null,
  photo_url text,
  document_name text check (document_name is null or char_length(document_name) <= 255),
  status public.batch_status not null default 'menunggu',
  is_simulated boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (harvest_date <= registration_date)
);
grant select, insert, update on public.batches to authenticated;
grant all on public.batches to service_role;
alter table public.batches enable row level security;
create policy "Signed-in read batches" on public.batches for select to authenticated using (true);
create policy "Signed-in create batches" on public.batches for insert to authenticated with check (created_by = auth.uid() and is_simulated = false);
create policy "Signed-in update batches" on public.batches for update to authenticated using (true);

-- ===== Local knowledge (5 indicators) =====
create table public.local_knowledge (
  id uuid primary key default gen_random_uuid(),
  indicator_key text not null unique,
  name text not null,
  description text not null default '' check (char_length(description) <= 2000),
  method text not null default '' check (char_length(method) <= 2000),
  reference text not null default '' check (char_length(reference) <= 2000),
  source text not null default '' check (char_length(source) <= 2000),
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
grant select, update on public.local_knowledge to authenticated;
grant all on public.local_knowledge to service_role;
alter table public.local_knowledge enable row level security;
create policy "Signed-in read knowledge" on public.local_knowledge for select to authenticated using (true);
create policy "Signed-in update knowledge" on public.local_knowledge for update to authenticated using (true);

-- ===== Sources =====
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('Wawancara petani','Produsen','Penggilingan','Narasumber lain','Literatur')),
  name text not null check (char_length(name) between 2 and 100),
  source_date date,
  summary text not null check (char_length(summary) between 5 and 1000),
  is_simulated boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.sources to authenticated;
grant all on public.sources to service_role;
alter table public.sources enable row level security;
create policy "Signed-in read sources" on public.sources for select to authenticated using (true);
create policy "Signed-in add sources" on public.sources for insert to authenticated with check (created_by = auth.uid() and is_simulated = false);
create policy "Signed-in update sources" on public.sources for update to authenticated using (true);
create policy "Signed-in delete non-sim sources" on public.sources for delete to authenticated using (is_simulated = false);

-- ===== Verifications =====
create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  status public.batch_status not null,
  inspector text not null check (char_length(inspector) between 2 and 100),
  notes text not null default '' check (char_length(notes) <= 2000),
  evidence text not null default '' check (char_length(evidence) <= 1000),
  approved boolean not null default false,
  is_simulated boolean not null default false,
  created_by uuid,
  inspected_at timestamptz not null default now()
);
create index on public.verifications (batch_id, inspected_at desc);
grant select on public.verifications to authenticated;
grant all on public.verifications to service_role;
alter table public.verifications enable row level security;
create policy "Signed-in read verifications" on public.verifications for select to authenticated using (true);

create table public.verification_results (
  id uuid primary key default gen_random_uuid(),
  verification_id uuid not null references public.verifications(id) on delete cascade,
  knowledge_id uuid not null references public.local_knowledge(id),
  observation text not null default '' check (char_length(observation) <= 1000),
  result public.indicator_result not null default 'belum',
  unique (verification_id, knowledge_id)
);
grant select on public.verification_results to authenticated;
grant all on public.verification_results to service_role;
alter table public.verification_results enable row level security;
create policy "Signed-in read results" on public.verification_results for select to authenticated using (true);

-- ===== Simulated chain records =====
create table public.chain_records (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  data_hash text not null check (data_hash ~ '^0x[0-9a-f]{64}$'),
  recorder text not null check (char_length(recorder) between 2 and 100),
  status text not null default 'SIMULASI' check (status = 'SIMULASI'),
  network text not null default 'SIMULASI (lokal, bukan jaringan nyata)',
  block_number bigint check (block_number is null),
  tx_hash text check (tx_hash is null),
  created_by uuid,
  recorded_at timestamptz not null default now()
);
grant select, insert on public.chain_records to authenticated;
grant all on public.chain_records to service_role;
alter table public.chain_records enable row level security;
create policy "Signed-in read chain" on public.chain_records for select to authenticated using (true);
create policy "Signed-in add chain" on public.chain_records for insert to authenticated with check (created_by = auth.uid());

-- ===== Audit logs =====
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  activity public.audit_activity not null,
  summary text not null,
  actor_name text not null,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.audit_logs (batch_id, created_at);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Signed-in read audit" on public.audit_logs for select to authenticated using (true);

-- ===== Triggers: audit + status sync =====
create or replace function public.trg_batch_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into audit_logs(batch_id, activity, summary, actor_name, is_simulated)
    values (new.id, 'registrasi', 'Batch didaftarkan di aplikasi.', current_actor(), new.is_simulated);
  elsif (new.product_name, new.variety, new.producer, new.origin, new.harvest_date, new.photo_url, new.document_name)
     is distinct from (old.product_name, old.variety, old.producer, old.origin, old.harvest_date, old.photo_url, old.document_name) then
    new.updated_at := now();
    insert into audit_logs(batch_id, activity, summary, actor_name, is_simulated)
    values (new.id, 'perubahan', 'Data identitas batch diperbarui.', current_actor(), new.is_simulated);
  end if;
  return new;
end $$;
create trigger batches_audit_ins after insert on public.batches for each row execute function public.trg_batch_audit();
create trigger batches_audit_upd before update on public.batches for each row execute function public.trg_batch_audit();

create or replace function public.trg_chain_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs(batch_id, activity, summary, actor_name, is_simulated, created_at)
  values (new.batch_id, 'blockchain', 'Hash dicatat di simulasi lokal (SIMULASI) — belum dikirim ke jaringan nyata.', new.recorder, true, new.recorded_at);
  return new;
end $$;
create trigger chain_audit after insert on public.chain_records for each row execute function public.trg_chain_audit();

-- ===== Atomic, validated verification save =====
create or replace function public.save_verification(
  _batch_id uuid, _status public.batch_status, _inspector text, _notes text, _evidence text, _approve boolean, _results jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; r jsonb; n_checked int := 0; n_sesuai int := 0; n_total int; v_sim boolean;
begin
  if auth.uid() is null then raise exception 'Harus login untuk menyimpan pemeriksaan'; end if;
  select is_simulated into v_sim from batches where id = _batch_id;
  if not found then raise exception 'Batch tidak ditemukan'; end if;
  if char_length(trim(coalesce(_inspector,''))) < 2 then raise exception 'Nama pemeriksa wajib diisi'; end if;
  select count(*) into n_total from local_knowledge;
  if jsonb_array_length(_results) <> n_total then raise exception 'Hasil untuk kelima indikator wajib dikirim'; end if;
  for r in select * from jsonb_array_elements(_results) loop
    if (r->>'result') <> 'belum' then n_checked := n_checked + 1; end if;
    if (r->>'result') = 'sesuai' then n_sesuai := n_sesuai + 1; end if;
  end loop;
  if _status <> 'menunggu' and n_checked < n_total then
    raise exception 'Status akhir hanya bisa ditetapkan setelah kelima indikator diperiksa';
  end if;
  if _status = 'sesuai' and n_sesuai < n_total then
    raise exception 'Status Sesuai memerlukan semua indikator bernilai sesuai';
  end if;
  if _approve and _status = 'menunggu' then raise exception 'Pilih status akhir sebelum mengesahkan'; end if;

  insert into verifications(batch_id, status, inspector, notes, evidence, approved, created_by, is_simulated)
  values (_batch_id, _status, trim(_inspector), coalesce(_notes,''), coalesce(_evidence,''), _approve, auth.uid(), false)
  returning id into v_id;

  insert into verification_results(verification_id, knowledge_id, observation, result)
  select v_id, (x->>'knowledge_id')::uuid, left(coalesce(x->>'observation',''),1000), (x->>'result')::indicator_result
  from jsonb_array_elements(_results) x;

  update batches set status = _status where id = _batch_id;

  insert into audit_logs(batch_id, activity, summary, actor_name, is_simulated)
  values (_batch_id, 'pemeriksaan', 'Pemeriksaan disimpan: ' || _status::text, trim(_inspector), false);
  if _approve then
    insert into audit_logs(batch_id, activity, summary, actor_name, is_simulated)
    values (_batch_id, 'pengesahan', 'Hasil pemeriksaan disahkan oleh pemeriksa.', trim(_inspector), false);
  end if;
  return v_id;
end $$;
revoke all on function public.save_verification(uuid, public.batch_status, text, text, text, boolean, jsonb) from public, anon;
grant execute on function public.save_verification(uuid, public.batch_status, text, text, text, boolean, jsonb) to authenticated;

-- ===== Public (consumer) view: no producer name, no actor names =====
create or replace function public.get_public_batch(_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'batch_code', b.batch_code, 'product_name', b.product_name, 'variety', b.variety, 'origin', b.origin,
    'harvest_date', b.harvest_date, 'registration_date', b.registration_date, 'photo_url', b.photo_url,
    'status', b.status, 'is_simulated', b.is_simulated,
    'results', coalesce((
      select jsonb_agg(jsonb_build_object('name', k.name, 'result', vr.result) order by k.sort_order)
      from verification_results vr join local_knowledge k on k.id = vr.knowledge_id
      where vr.verification_id = (select v.id from verifications v where v.batch_id = b.id order by v.inspected_at desc limit 1)
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('activity', a.activity, 'summary', a.summary, 'created_at', a.created_at, 'is_simulated', a.is_simulated) order by a.created_at)
      from audit_logs a where a.batch_id = b.id
    ), '[]'::jsonb)
  )
  from batches b where b.batch_code = _code
$$;
grant execute on function public.get_public_batch(text) to anon, authenticated;

-- ===== Seed: indicators + clearly labelled SIMULASI data =====
insert into public.local_knowledge (indicator_key, name, description, method, reference, source, sort_order) values
('varietas','Varietas beras','Kecocokan varietas yang diklaim dengan ciri fisik dan dokumen benih.','Pencocokan dokumen benih dan ciri morfologi bulir.','(isi data referensi varietas)','(isi sumber)',1),
('bulir','Bentuk bulir','Panjang, ramping/bulat, warna, dan kebeningan bulir.','Pengamatan visual dan pengukuran sampel bulir.','(isi ukuran/rasio referensi)','(isi sumber)',2),
('aroma','Aroma','Aroma khas beras mentah maupun setelah dimasak.','Uji cium oleh penguji berpengalaman.','(isi deskripsi aroma referensi)','(isi sumber)',3),
('asal','Asal sawah','Kesesuaian wilayah produksi yang diklaim dengan bukti lapangan.','Cek dokumen, lokasi, dan konfirmasi kelompok tani.','(isi wilayah referensi)','(isi sumber)',4),
('campuran','Indikasi pencampuran','Adanya bulir dari varietas lain atau beras berbeda kualitas.','Sortir sampel dan hitung proporsi bulir berbeda.','(isi ambang batas)','(isi sumber)',5);

insert into public.sources (source_type, name, source_date, summary, is_simulated)
values ('Wawancara petani','(Contoh) Narasumber belum diisi', null, 'SIMULASI — ganti dengan catatan wawancara asli.', true);

insert into public.batches (id, batch_code, product_name, variety, producer, origin, harvest_date, registration_date, is_simulated) values
('00000000-0000-4000-8000-000000000001','SIM-BRS-001','Beras Pandan Wangi (SIMULASI)','Pandan Wangi','Petani Contoh A','Contoh: Kab. Cianjur','2026-08-10','2026-09-01',true),
('00000000-0000-4000-8000-000000000002','SIM-BRS-002','Beras Rojolele (SIMULASI)','Rojolele','Petani Contoh B','Contoh: Kab. Klaten','2026-08-20','2026-09-05',true),
('00000000-0000-4000-8000-000000000003','SIM-BRS-003','Beras Mentik Susu (SIMULASI)','Mentik Susu','Petani Contoh C','Contoh: Kab. Magelang','2026-07-28','2026-08-15',true);

insert into public.verifications (id, batch_id, status, inspector, notes, approved, is_simulated, inspected_at) values
('00000000-0000-4000-9000-000000000002','00000000-0000-4000-8000-000000000002','lanjutan','Pemeriksa Contoh','Data contoh SIMULASI — bukan hasil pemeriksaan nyata.',false,true,'2026-09-10T03:00:00Z'),
('00000000-0000-4000-9000-000000000003','00000000-0000-4000-8000-000000000003','sesuai','Pemeriksa Contoh','Data contoh SIMULASI.',true,true,'2026-08-20T02:00:00Z');

insert into public.verification_results (verification_id, knowledge_id, observation, result)
select '00000000-0000-4000-9000-000000000002', id,
  case when indicator_key='bulir' then 'SIMULASI: sebagian bulir tampak lebih ramping.' else '' end,
  case when indicator_key='bulir' then 'meragukan'::indicator_result else 'belum'::indicator_result end
from public.local_knowledge;
insert into public.verification_results (verification_id, knowledge_id, observation, result)
select '00000000-0000-4000-9000-000000000003', id, 'SIMULASI', 'sesuai' from public.local_knowledge;

update public.batches set status='lanjutan' where id='00000000-0000-4000-8000-000000000002';
update public.batches set status='sesuai' where id='00000000-0000-4000-8000-000000000003';

insert into public.audit_logs (batch_id, activity, summary, actor_name, is_simulated, created_at) values
('00000000-0000-4000-8000-000000000002','pemeriksaan','Pemeriksaan contoh (SIMULASI).','Pemeriksa Contoh',true,'2026-09-10T03:00:00Z'),
('00000000-0000-4000-8000-000000000003','pemeriksaan','Pemeriksaan contoh (SIMULASI).','Pemeriksa Contoh',true,'2026-08-20T02:00:00Z'),
('00000000-0000-4000-8000-000000000003','pengesahan','Hasil disahkan (SIMULASI).','Pemeriksa Contoh',true,'2026-08-21T02:00:00Z');

insert into public.chain_records (batch_id, data_hash, recorder, recorded_at)
values ('00000000-0000-4000-8000-000000000003', '0x' || repeat('a1b2c3d4', 8), 'Admin Contoh', '2026-08-21T03:00:00Z');

-- registration audit for seeded batches should use registration date
update public.audit_logs a set created_at = b.registration_date::timestamptz
from public.batches b where a.batch_id = b.id and a.activity = 'registrasi' and b.is_simulated;
