select id, url, position
from product_images
where product_id = :productId
order by position asc
