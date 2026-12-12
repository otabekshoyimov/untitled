create table users (
  id text primary key not null,
  phone text not null unique check (length(trim(phone)) > 0),
  name text not null check (length(trim(name)) > 0),
  password_hash text not null,
  created_at text not null default current_timestamp
);
create table stores (
  id text primary key not null,
  owner_id text not null references users(id) on delete cascade,
  slug text not null unique check (length(trim(slug)) > 0),
  name text not null check (length(trim(name)) > 0),
  tagline text not null default '',
  telegram_username text,
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at text not null default current_timestamp
);
create table domains (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  domain_name text not null unique check (length(trim(domain_name)) > 0),
  pscloud_domain_id text,
  status text not null default 'pending' check (status in ('pending', 'active', 'expired')),
  expires_at text,
  created_at text not null default current_timestamp
);
create table products (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  price_uzs integer not null check (price_uzs >= 0),
  stock integer not null default 0 check (stock >= 0),
  active integer not null default 1 check (active in (0, 1)),
  created_at text not null default current_timestamp
);
create index idx_domains_store_id on domains(store_id);
create index idx_products_store_id on products(store_id);
create index idx_stores_owner_id on stores(owner_id);
