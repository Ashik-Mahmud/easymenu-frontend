export type SmsCreditTransactionType =
  | "PLAN_GRANT"
  | "ADMIN_TOPUP"
  | "DEDUCTION"
  | "REFUND"
  | "ADJUSTMENT";

export type SmsPurpose = "OTP" | "BILL_RECEIPT" | "SALARY_PAID" | "TEST";

export type SmsStatus = "SENT" | "FAILED" | "SKIPPED";

export interface SmsBalanceResponse {
  hotelId: string;
  smsCredits: number;
}

export interface SmsLogItem {
  id: string;
  hotelId?: string;
  hotel?: { name: string };
  purpose: SmsPurpose;
  recipientPhone: string;
  message: string;
  status: SmsStatus;
  providerResponse?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface SmsCreditTransactionItem {
  id: string;
  hotelId: string;
  hotel?: { name: string };
  type: SmsCreditTransactionType;
  amount: number;
  balanceAfter: number;
  pricePaid?: number | null;
  note?: string | null;
  createdAt: string;
}

export interface SmsGatewayBalanceResponse {
  ok: boolean;
  balance: string | number | null;
  raw?: string;
}
