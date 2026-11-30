import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { repository } from "@/lib/repository";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { Enquiry } from "@/types";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<
  Enquiry["status"],
  { label: string; fillArgb: string; fontArgb: string }
> = {
  new: { label: "New", fillArgb: "FFFEF3C7", fontArgb: "FF92400E" },
  contacted: { label: "Contacted", fillArgb: "FFE0F2FE", fontArgb: "FF075985" },
  booked: { label: "Booked", fillArgb: "FFD1FAE5", fontArgb: "FF065F46" },
  cancelled: { label: "Cancelled", fillArgb: "FFF1F5F9", fontArgb: "FF475569" },
};

const TRIP_TYPE_LABELS: Record<string, string> = {
  local: "Local City",
  outstation: "Outstation",
  round_trip: "Round Trip",
  one_way: "One Way",
};

function formatIstDateTime(isoDate?: string): string {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return String(isoDate);

  // sv-SE yields YYYY-MM-DD HH:mm which sorts chronologically in Excel
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/**
 * GET /api/admin/enquiries/export
 *
 * Exports all stored customer enquiries as an Excel (.xlsx) workbook with
 * frozen headers and AutoFilter enabled so leads can be sorted & filtered easily.
 */
export async function GET() {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const enquiries = await repository.getEnquiries();

    // Sort newest inquiries first by default
    const sortedEnquiries = [...enquiries].sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.createdAt || 0).getTime() || 0;
      return timeB - timeA;
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Admin Portal";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Customer Enquiries", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    sheet.columns = [
      { header: "Sr. No.", key: "srNo", width: 9 },
      { header: "Status", key: "status", width: 14 },
      { header: "Enquired On (IST)", key: "createdAt", width: 20 },
      { header: "Customer Name", key: "name", width: 24 },
      { header: "Phone Number", key: "phone", width: 18 },
      { header: "Email", key: "email", width: 28 },
      { header: "Travel Date", key: "travelDate", width: 14 },
      { header: "Pickup Location", key: "pickupLocation", width: 24 },
      { header: "Destination", key: "destination", width: 26 },
      { header: "Vehicle / Bus Type", key: "busType", width: 28 },
      { header: "Passengers", key: "passengers", width: 13 },
      { header: "Trip Type", key: "tripType", width: 14 },
      { header: "Approx. KM", key: "approxDistanceKm", width: 14 },
      { header: "Client Notes", key: "message", width: 42 },
      { header: "Enquiry ID", key: "id", width: 26 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.height = 26;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF0F172A" },
      };
      cell.alignment = { vertical: "middle", horizontal: "left" };
      cell.border = {
        bottom: { style: "medium", color: { argb: "FFFBBF24" } },
      };
    });

    // Enable sort & filter dropdowns across all header columns
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.columns.length },
    };

    sortedEnquiries.forEach((enq, index) => {
      const statusInfo = STATUS_STYLE[enq.status] ?? {
        label: String(enq.status || "New"),
        fillArgb: "FFF1F5F9",
        fontArgb: "FF334155",
      };

      const row = sheet.addRow({
        srNo: index + 1,
        status: statusInfo.label,
        createdAt: formatIstDateTime(enq.createdAt),
        name: enq.name || "",
        phone: String(enq.phone || ""),
        email: enq.email || "",
        travelDate: enq.travelDate || "",
        pickupLocation: enq.pickupLocation || "",
        destination: enq.destination || "",
        busType: enq.busType || "",
        passengers:
          typeof enq.passengers === "number" ? enq.passengers : Number(enq.passengers) || 0,
        tripType: TRIP_TYPE_LABELS[enq.tripType] || enq.tripType || "",
        approxDistanceKm:
          typeof enq.approxDistanceKm === "number" ? enq.approxDistanceKm : "",
        message: enq.message || "",
        id: enq.id || "",
      });

      row.alignment = { vertical: "middle", wrapText: false };
      row.height = 22;

      // Subtle zebra striping on non-status cells
      const isEven = index % 2 === 1;
      row.eachCell((cell, colNumber) => {
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        };

        if (colNumber === 2) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: statusInfo.fillArgb },
          };
          cell.font = { bold: true, color: { argb: statusInfo.fontArgb } };
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else if (isEven) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF8FAFC" },
          };
        }
      });

      // Keep phone number formatted as plain text so Excel never uses scientific notation
      const phoneCell = row.getCell("phone");
      phoneCell.numFmt = "@";

      // Wrap notes cell so multi-line messages remain readable
      const notesCell = row.getCell("message");
      notesCell.alignment = { vertical: "middle", wrapText: true };
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const todayDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="customer-enquiries-${todayDate}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/enquiries/export] Failed:", error);
    return NextResponse.json(
      { error: "Failed to export enquiries to Excel" },
      { status: 500 }
    );
  }
}
