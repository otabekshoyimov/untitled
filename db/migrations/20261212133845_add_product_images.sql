create table product_images (
  id text primary key not null,
  product_id text not null references products(id) on delete cascade,
  url text not null,
  position integer not null default 0,
  created_at text not null default current_timestamp
);
create index idx_product_images_product_id on product_images(product_id);
