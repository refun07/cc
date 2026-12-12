export function nextBookingPayment(booking) {
  const due = Number(booking?.due_amount || 0);
  return { option: "full", amount: due };
}
