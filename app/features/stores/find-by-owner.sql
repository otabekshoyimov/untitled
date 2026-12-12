select id, slug, name, tagline, telegram_username, status
from stores
where owner_id = :ownerId
order by created_at asc
limit 1
