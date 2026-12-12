update products
set title = :title, description = :description, price_uzs = :priceUzs
where id = :id and store_id = :storeId
