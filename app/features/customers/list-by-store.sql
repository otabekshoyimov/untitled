select
  customers.id,
  customers.phone,
  customers.location,
  customers.created_at,
  count(orders.id) as order_count,
  coalesce(sum(orders.total_uzs), 0) as total_spent_uzs,
  max(orders.created_at) as last_order_at
from customers
left join orders on orders.customer_id = customers.id
where customers.store_id = :storeId
group by customers.id
order by coalesce(max(orders.created_at), customers.created_at) desc
