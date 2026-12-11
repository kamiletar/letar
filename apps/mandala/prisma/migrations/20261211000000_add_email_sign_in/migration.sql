-- Хранилище общего почтового входа. Аккаунты и сессии остаются в действующих таблицах.
CREATE TABLE letar_email_sign_in (
  browser_key text PRIMARY KEY,
  current_challenge jsonb,
  pending_challenge jsonb,
  redeemed_challenge_id text,
  verified_at bigint,
  attempts integer NOT NULL DEFAULT 0,
  touched_at bigint NOT NULL
);

CREATE UNIQUE INDEX letar_email_sign_in_current_id
  ON letar_email_sign_in ((current_challenge->>'id'))
  WHERE current_challenge IS NOT NULL;

CREATE INDEX letar_email_sign_in_touched_at ON letar_email_sign_in (touched_at);

CREATE TABLE letar_email_sign_in_rate (
  rate_key text PRIMARY KEY,
  retry_at bigint NOT NULL
);
