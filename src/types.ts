export interface Profile {
  id: string;
  full_name: string;
  phone_number: string;
  is_platform_admin?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  type: string;
  join_code: string;
  loan_interest_rate: number;
  late_penalty_percentage: number;
}

export interface Membership {
  id: string;
  user_id: string;
  organization_id: string;
  role: 'owner' | 'treasurer' | 'secretary' | 'member' | 'auditor';
  status: 'invited' | 'active' | 'suspended' | 'exited';
  joined_at: string;
  profiles?: Profile;
}

export interface LedgerLine {
  id: string;
  debit: number;
  credit: number;
  member_id: string;
  journal_entry_id: string;
  journal_entries?: JournalEntry;
  accounts?: { code: string; name: string };
}

export interface JournalEntry {
  id: string;
  date: string;
  description: string;
  status: 'draft' | 'pending_approval' | 'posted' | 'reversed';
  created_at: string;
  ledger_lines?: LedgerLine[];
}

export interface Loan {
  id: string;
  organization_id: string;
  member_id: string;
  amount: number;
  interest_rate: number;
  duration_months: number;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed' | 'repaid' | 'defaulted';
  created_at: string;
  approved_by?: string;
  approved_at?: string;
  disbursed_at?: string;
  total_repaid: number;
  profiles?: Profile;
}

export interface Subscription {
  id: string;
  organization_id: string;
  plan_name: string;
  price: number;
  status: string;
  renewal_date: string;
}

export interface MpesaTransaction {
  id: string;
  trans_id: string;
  phone_number: string;
  amount: number;
  trans_time: string;
  status: 'unmatched' | 'matched' | 'exception';
  matched_member_id?: string;
}