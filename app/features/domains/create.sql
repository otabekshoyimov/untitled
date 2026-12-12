insert into domains (id, store_id, domain_name, pscloud_domain_id, status, expires_at)
values (:id, :storeId, :domainName, :pscloudDomainId, :status, :expiresAt)
returning id, domain_name, status
