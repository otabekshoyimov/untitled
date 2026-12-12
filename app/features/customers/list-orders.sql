select id, phone, location, total_uzs, status, created_at
from orders
where customer_id = :customerId and store_id = :storeId
order by created_at desc
