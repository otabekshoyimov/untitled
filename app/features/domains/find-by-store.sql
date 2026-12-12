select id, domain_name, status, expires_at, created_at
from domains
where store_id = :storeId
order by created_at desc
