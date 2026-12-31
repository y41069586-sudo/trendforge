-- Whoever describes a whole game gets all of it read, not only its beginning.
alter table generations drop constraint generations_prompt_check;
alter table generations add constraint generations_prompt_check check (char_length(prompt) between 8 and 12000);
