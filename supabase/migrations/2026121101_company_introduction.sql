-- Optional seller-authored public introduction; existing profile ownership rules apply.
alter table public.profiles add column company_introduction text;
alter table public.profiles add constraint profiles_company_introduction_length
  check (company_introduction is null or char_length(company_introduction) <= 2000);
comment on column public.profiles.company_introduction is
  'Optional public company introduction shown on consumer listings. Clearing the text hides the introduction.';
