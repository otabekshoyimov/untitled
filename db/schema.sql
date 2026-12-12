create table users (
  id text primary key not null,
  phone text not null unique check (length(trim(phone)) > 0),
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

create index idx_stores_owner_id on stores(owner_id);

create table domains (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  domain_name text not null unique check (length(trim(domain_name)) > 0),
  pscloud_domain_id text,
  status text not null default 'pending' check (status in ('pending', 'active', 'expired')),
  expires_at text,
  created_at text not null default current_timestamp
);

create index idx_domains_store_id on domains(store_id);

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

create index idx_products_store_id on products(store_id);

create table product_images (
  id text primary key not null,
  product_id text not null references products(id) on delete cascade,
  url text not null,
  position integer not null default 0,
  created_at text not null default current_timestamp
);

create index idx_product_images_product_id on product_images(product_id);

create table customers (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  phone text not null check (length(trim(phone)) > 0),
  location text not null default '',
  created_at text not null default current_timestamp,
  unique(store_id, phone)
);

create index idx_customers_store_id on customers(store_id);

create table orders (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  customer_id text not null references customers(id) on delete cascade,
  phone text not null,
  location text not null default '',
  lat real,
  lng real,
  total_uzs integer not null check (total_uzs >= 0),
  status text not null default 'new' check (status in ('new', 'confirmed', 'delivered', 'cancelled')),
  created_at text not null default current_timestamp
);

create index idx_orders_store_id on orders(store_id);
create index idx_orders_customer_id on orders(customer_id);
