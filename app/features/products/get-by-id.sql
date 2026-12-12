select id, store_id, title, description, price_uzs, stock, active, created_at
from products
where id = :id and store_id = :storeId
limit 1
