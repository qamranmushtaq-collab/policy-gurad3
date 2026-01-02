-- Create Recipes Table
create table public.recipes (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  ingredients text not null, -- Storing as text (newline separated) or could be jsonb
  instructions text not null,
  cooking_time text,
  image_url text,
  user_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Recipes
alter table public.recipes enable row level security;

-- Policies for Recipes
create policy "Public recipes are viewable by everyone." on public.recipes
  for select using (true);

create policy "Users can insert their own recipes." on public.recipes
  for insert with check (auth.uid() = user_id);

create policy "Users can update own recipes." on public.recipes
  for update using (auth.uid() = user_id);

create policy "Users can delete own recipes." on public.recipes
  for delete using (auth.uid() = user_id);


-- Create Likes Table
create table public.likes (
  id uuid default gen_random_uuid() primary key,
  recipe_id uuid references public.recipes on delete cascade not null,
  user_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(recipe_id, user_id) -- Ensure user can only like a recipe once
);

-- Enable RLS for Likes
alter table public.likes enable row level security;

-- Policies for Likes
create policy "Likes are viewable by everyone." on public.likes
  for select using (true);

create policy "Authenticated users can insert likes." on public.likes
  for insert with check (auth.uid() = user_id);

create policy "Users can delete their own likes." on public.likes
  for delete using (auth.uid() = user_id);


-- Create Comments Table
create table public.comments (
  id uuid default gen_random_uuid() primary key,
  recipe_id uuid references public.recipes on delete cascade not null,
  user_id uuid references auth.users not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Comments
alter table public.comments enable row level security;

-- Policies for Comments
create policy "Comments are viewable by everyone." on public.comments
  for select using (true);

create policy "Authenticated users can insert comments." on public.comments
  for insert with check (auth.uid() = user_id);

create policy "Users can delete their own comments." on public.comments
  for delete using (auth.uid() = user_id);

create policy "Recipe owners can delete comments on their recipes." on public.comments
  for delete using (
    exists (
      select 1 from public.recipes
      where public.recipes.id = public.comments.recipe_id
      and public.recipes.user_id = auth.uid()
    )
  );

-- Function to handle updated_at
create or replace function public.handle_updated_at() 
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger handle_recipes_updated_at
before update on public.recipes
for each row execute procedure public.handle_updated_at();
