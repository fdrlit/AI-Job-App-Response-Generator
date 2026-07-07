-- Profile poverh auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  free_generations_used int default 0,
  created_at timestamptz default now()
);

create table generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  anon_id uuid,
  country text not null,
  language text not null,
  industry text,
  job_description text not null,
  candidate_background text not null,
  tone text not null,
  result_text text,
  created_at timestamptz default now()
);
create index generations_user_id_idx on generations(user_id);
create index generations_anon_id_idx on generations(anon_id);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  provider text check (provider in ('stripe','lemonsqueezy','nowpayments')),
  provider_customer_id text,
  provider_subscription_id text,
  status text check (status in ('active','canceled','past_due','pending')),
  plan text,
  current_period_end timestamptz,
  created_at timestamptz default now()
);
create unique index subscriptions_user_provider_idx on subscriptions(user_id, provider);

create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  provider text check (provider in ('stripe','lemonsqueezy','nowpayments')),
  provider_payment_id text unique,
  amount numeric,
  currency text,
  status text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table generations enable row level security;
alter table subscriptions enable row level security;
alter table payments enable row level security;

create policy "own profile select" on profiles for select using (auth.uid() = id);
create policy "own profile update" on profiles for update using (auth.uid() = id);

create policy "own generations select" on generations for select using (auth.uid() = user_id);
create policy "own generations insert" on generations for insert with check (auth.uid() = user_id or user_id is null);

create policy "own subscriptions select" on subscriptions for select using (auth.uid() = user_id);

create policy "own payments select" on payments for select using (auth.uid() = user_id);

-- auto-create profile row on signup
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
