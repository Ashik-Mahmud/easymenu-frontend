export interface PaymentMethodBreakdown {
  paymentMethod: string;
  orderCount: number;
  amount: number;
}

export interface ExpenseCategoryBreakdown {
  category: string;
  count: number;
  amount: number;
}

export interface ProfitLossSummary {
  startDate: string;
  endDate: string;
  totalSales: number;
  totalExpenses: number;
  totalSalariesPaid: number;
  netProfit: number;
  totalOutflow: number;
  profitMargin: number;
  salesBreakdown: {
    orderCount: number;
    grossSales: number;
    totalDiscount: number;
    totalVat: number;
    netSalesExclVat: number;
    averageOrderValue: number;
    unpaidOrderCount: number;
    unpaidAmount: number;
    byPaymentMethod: PaymentMethodBreakdown[];
  };
  expenseBreakdown: {
    count: number;
    byCategory: ExpenseCategoryBreakdown[];
  };
  salaryBreakdown: {
    paymentCount: number;
    baseAmount: number;
    bonus: number;
    deduction: number;
    totalPaid: number;
  };
}
