-- Car sections: every car belongs to one of seven catalog sections.
-- Sections: Sedan, SUV, Hatchback, Sports, Electric/Hybrid, Luxury, Pickup.
-- This migration does not delete or hide any car. It only renames the two
-- old labels (Coupe, Truck) and adds a check for new writes.
-- Keep the list in sync with backend/src/utils/carCategories.js.

update public.cars set category = 'Sports' where category = 'Coupe';
update public.cars set category = 'Pickup' where category = 'Truck';

-- NOT VALID: existing rows with another old label are not rejected. Such a car
-- keeps its value until an admin picks a section; any new write must be a section.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cars_category_check') then
    alter table public.cars add constraint cars_category_check
      check (category is null or category in ('Sedan', 'SUV', 'Hatchback', 'Sports', 'Electric/Hybrid', 'Luxury', 'Pickup'))
      not valid;
  end if;
end
$$;

-- Catalog listing filters by section and sorts by brand and model.
create index if not exists cars_category_idx on public.cars (category);
create index if not exists cars_brand_model_idx on public.cars (brand, model);
