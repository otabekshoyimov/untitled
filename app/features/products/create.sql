insert into products (id, store_id, title, description, price_uzs, stock)
values (:id, :storeId, :title, :description, :priceUzs, :stock)
returning id, title, price_uzs, stock
