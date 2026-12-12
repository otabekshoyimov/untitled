insert into stores (id, owner_id, slug, name, tagline)
values (:id, :ownerId, :slug, :name, :tagline)
returning id, slug, name, tagline, status
