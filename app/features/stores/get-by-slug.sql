select
  s.id,
  s.slug,
  s.name,
  s.tagline,
  s.telegram_username,
  s.status,
  (select count(*) from products p where p.store_id = s.id and p.active = 1) as product_count
from stores s
where s.slug = :slug
limit 1
