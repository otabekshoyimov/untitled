create table customers (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  phone text not null check (length(trim(phone)) > 0),
  location text not null default '',
  created_at text not null default current_timestamp,
  unique(store_id, phone)
);
create table orders (
  id text primary key not null,
  store_id text not null references stores(id) on delete cascade,
  customer_id text not null references customers(id) on delete cascade,
  phone text not null,
  location text not null default '',
  total_uzs integer not null check (total_uzs >= 0),
  status text not null default 'new' check (status in ('new', 'confirmed', 'delivered', 'cancelled')),
  created_at text not null default current_timestamp
);
create index idx_customers_store_id on customers(store_id);
create index idx_orders_customer_id on orders(customer_id);
create index idx_orders_store_id on orders(store_id);
