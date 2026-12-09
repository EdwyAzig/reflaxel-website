-- Optional additive setup for an existing Studio bucket. Review in the chosen project first.
-- Preserves private access, roles, limits and immutability; adds only the three font extensions.
update storage.buckets
set allowed_mime_types = case when allowed_mime_types is null then null else
  array(select distinct unnest(allowed_mime_types || array['font/woff2','font/ttf','font/otf'])) end
where id = 'studio-assets';
alter policy studio_asset_create on storage.objects with check (
  bucket_id='studio-assets' and private.studio_role((storage.foldername(name))[1]) in ('owner','editor')
  and name ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.(png|jpeg|webp|woff2|ttf|otf)$'
);
