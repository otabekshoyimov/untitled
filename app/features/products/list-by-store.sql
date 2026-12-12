select
  products.id,
  products.title,
  products.description,
  products.price_uzs,
  products.stock,
  products.active,
  products.created_at,
  (
    select product_images.url
    from product_images
    where product_images.product_id = products.id
    order by product_images.position asc
    limit 1
  ) as image_url
from products
where products.store_id = :storeId
order by products.created_at desc
