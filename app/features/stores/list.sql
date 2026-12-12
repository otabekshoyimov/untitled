select id, slug, name, tagline, created_at
from stores
where status = 'active'
order by created_at desc
limit 20
