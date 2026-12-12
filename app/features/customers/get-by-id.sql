select id, store_id, phone, location, created_at
from customers
where id = :id and store_id = :storeId
limit 1
