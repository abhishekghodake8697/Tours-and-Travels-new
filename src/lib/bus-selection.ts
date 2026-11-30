import { Bus } from "@/types";

export const SELECT_BUS_EVENT = "royalwheels:select-bus-for-enquiry";

export interface SelectBusEventDetail {
  busId: string;
  busType: string;
}

/**
 * Formats a unique, seat-inclusive option label/value so vehicles with the
 * same name (e.g. 20-seat vs 17-seat Tempo Traveller) map distinctly.
 */
export function formatBusTypeLabel(
  bus: Pick<Bus, "name" | "seatingCapacity">
): string {
  return `${bus.name} (${bus.seatingCapacity} Seats)`;
}

/**
 * Dispatches a browser event to auto-fill the EnquiryForm's Preferred Bus Type
 * dropdown when a user clicks "Get Quote" on a bus card.
 */
export function dispatchSelectBusForEnquiry(
  bus: Pick<Bus, "id" | "name" | "seatingCapacity">,
  onSelectBus?: (busLabel: string) => void
): void {
  const busType = formatBusTypeLabel(bus);
  onSelectBus?.(busType);
  if (typeof window === "undefined") return;
  const detail: SelectBusEventDetail = {
    busId: bus.id,
    busType,
  };
  window.dispatchEvent(new CustomEvent<SelectBusEventDetail>(SELECT_BUS_EVENT, { detail }));
}
