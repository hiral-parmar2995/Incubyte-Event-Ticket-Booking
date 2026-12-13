export function validateTicketCount(tickets: number): void {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new Error("Tickets must be a positive integer");
  }
}
