insert into customers (id, store_id, phone, location)
values (:id, :storeId, :phone, :location)
on conflict(store_id, phone) do update set
  location = case when length(trim(excluded.location)) > 0 then excluded.location else customers.location end
returning id, phone, location
