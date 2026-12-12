update stores
set
  name = :name,
  slug = :slug,
  tagline = :tagline,
  telegram_username = :telegramUsername,
  status = :status
where id = :id
  and owner_id = :ownerId
returning id, slug, name, tagline, telegram_username, status
