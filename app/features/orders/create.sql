insert into orders (id, store_id, customer_id, phone, location, lat, lng, total_uzs, status)
values (:id, :storeId, :customerId, :phone, :location, :lat, :lng, :totalUzs, 'new')
returning id, total_uzs, created_at
