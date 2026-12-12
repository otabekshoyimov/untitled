select id, phone, password_hash
from users
where phone = :phone
limit 1
