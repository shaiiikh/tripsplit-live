-- Two more payment method labels: Raast (Pakistan's instant payment system) and Cash.
-- Still labels only: no account numbers, phone numbers or IBANs are ever stored.
alter type public.payment_method add value if not exists 'raast' after 'nayapay';
alter type public.payment_method add value if not exists 'cash' after 'bank_transfer';
