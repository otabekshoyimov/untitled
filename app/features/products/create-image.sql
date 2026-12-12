insert into product_images (id, product_id, url, position)
values (:id, :productId, :url, :position)
returning id, url
