select
  s.id,
  s.slug,
  s.name,
  s.tagline,
  s.status,
  d.domain_name
from domains d
join stores s on s.id = d.store_id
where d.domain_name = :domainName
  and d.status = 'active'
limit 1
