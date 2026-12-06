-- CNPJ alfanumérico (vigente desde jul/2026): 12 primeiras posições [0-9A-Z], 2 DV numéricos.
-- Valor de cada caractere = código ASCII - 48 (dígitos mantêm o valor). Mesmos pesos do módulo 11.
create or replace function private.cnpj_valido(p text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare w1 int[] := array[5,4,3,2,9,8,7,6,5,4,3,2]; w2 int[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
        s int; r int; d1 int; d2 int; i int;
begin
  if p is null then return true; end if;
  if p !~ '^[0-9A-Z]{12}[0-9]{2}$' or p ~ '^(.)\1{13}$' then return false; end if;
  s := 0; for i in 1..12 loop s := s + (ascii(substr(p,i,1)) - 48) * w1[i]; end loop;
  r := s % 11; d1 := case when r < 2 then 0 else 11 - r end;
  s := 0; for i in 1..13 loop s := s + (ascii(substr(p,i,1)) - 48) * w2[i]; end loop;
  r := s % 11; d2 := case when r < 2 then 0 else 11 - r end;
  return d1 = substr(p,13,1)::int and d2 = substr(p,14,1)::int;
end $$;
