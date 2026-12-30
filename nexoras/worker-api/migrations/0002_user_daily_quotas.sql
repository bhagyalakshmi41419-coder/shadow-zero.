-- Apply before enabling authenticated user quotas. Does not modify existing tables.
CREATE TABLE IF NOT EXISTS api_user_daily_quotas (
  user_key TEXT NOT NULL,
  day_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_key, day_start)
);
CREATE INDEX IF NOT EXISTS idx_api_user_daily_quotas_day ON api_user_daily_quotas(day_start);
