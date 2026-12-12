select id, customer_id, phone, location, lat, lng, total_uzs, status, created_at
from orders
where store_id = :storeId
order by created_at desc
