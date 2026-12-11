-- Keep the existing free API warm without provisioning a paid Render cron service.
create extension if not exists pg_net;
select cron.schedule(
  'concordat-api-health',
  '*/10 * * * *',
  $$select net.http_get(url := 'https://concordat-ai-api.onrender.com/health', timeout_milliseconds := 90000)$$
);
