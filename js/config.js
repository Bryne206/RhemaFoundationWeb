// ================= PUBLIC CONFIG =================
// These are PUBLIC keys — safe to use in frontend code.
// Supabase anon key is protected by Row Level Security (RLS).
// Paystack public key can only initiate payments, not access your account.

const CONFIG = {
  SUPABASE_URL: "https://ndvqhjugadhcfoevnzjr.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kdnFoanVnYWRoY2ZvZXZuempyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5OTk4NjAsImV4cCI6MjA5NTU3NTg2MH0.cR3e_RTlSMZJRKrkqPtdpR05RNSB9gOI-zc4ksqTYsY",
  PAYSTACK_PUBLIC_KEY: "pk_live_013681812da6313357bb787bc27365ca761c6112"
};
