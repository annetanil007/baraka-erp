-- Secure the prototype schema by default before adding tenant-aware API access.
-- Current UI data is browser-local. Operational tables stay unavailable to
-- authenticated clients until organization, branch, and role policies exist.

begin;
alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.sales_orders enable row level security;
alter table public.products enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.audit_logs enable row level security;
alter table public.inventory_cost_layers enable row level security;
alter table public.cogs_entries enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename::text = any (array[
        'branches', 'profiles', 'customers', 'sales_orders', 'products',
        'inventory_movements', 'audit_logs', 'inventory_cost_layers', 'cogs_entries'
      ])
  loop
    execute format('drop policy if exists %I on %I.%I',
      existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end $$;


drop policy if exists "Authenticated users can read branches" on public.branches;
drop policy if exists "Authenticated users can manage branches" on public.branches;
drop policy if exists "Users can read profiles" on public.profiles;
drop policy if exists "Users can update their profile" on public.profiles;
drop policy if exists "Authenticated users can read customers" on public.customers;
drop policy if exists "Authenticated users can manage customers" on public.customers;
drop policy if exists "Authenticated users can read sales orders" on public.sales_orders;
drop policy if exists "Authenticated users can manage sales orders" on public.sales_orders;
drop policy if exists "Authenticated users can read products" on public.products;
drop policy if exists "Authenticated users can manage products" on public.products;
drop policy if exists "Authenticated users can read inventory movements" on public.inventory_movements;
drop policy if exists "Authenticated users can create inventory movements" on public.inventory_movements;
drop policy if exists "Authenticated users can read audit logs" on public.audit_logs;
drop policy if exists "Authenticated users can create audit logs" on public.audit_logs;
drop policy if exists "Authenticated users can read inventory cost layers" on public.inventory_cost_layers;
drop policy if exists "Authenticated users can create inventory cost layers" on public.inventory_cost_layers;
drop policy if exists "Authenticated users can read COGS entries" on public.cogs_entries;
drop policy if exists "Authenticated users can create COGS entries" on public.cogs_entries;

revoke all privileges on table
  public.branches,
  public.profiles,
  public.customers,
  public.sales_orders,
  public.products,
  public.inventory_movements,
  public.audit_logs,
  public.inventory_cost_layers,
  public.cogs_entries
from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy "Users can update their own display name"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.post_cogs_for_sale(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_cost_layer_for_receipt() from public, anon, authenticated;
revoke execute on function public.post_cogs_after_sale() from public, anon, authenticated;

commit;
