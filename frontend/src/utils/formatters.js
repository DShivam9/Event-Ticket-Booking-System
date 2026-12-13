const inrCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatIndianRupees(amount) {
  const numericAmount = Number(amount);
  if (Number.isNaN(numericAmount)) {
    return "₹0.00";
  }
  return inrCurrencyFormatter.format(numericAmount);
}

export function formatEventDateTime(isoTimestamp) {
  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }
  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isEventInPast(isoTimestamp) {
  const eventTimestamp = new Date(isoTimestamp).getTime();
  if (Number.isNaN(eventTimestamp)) {
    return true;
  }
  return eventTimestamp <= Date.now();
}
