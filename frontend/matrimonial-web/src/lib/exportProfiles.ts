import type { AdminProfile, PublicProfileSummary } from "@/lib/api";

export type ExportFormat = "csv" | "pdf" | "excel";
export type ExportableProfile = PublicProfileSummary | AdminProfile;

function isAdminProfile(row: ExportableProfile): row is AdminProfile {
  return "fullName" in row;
}

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatCaste(row: ExportableProfile): string {
  if (!row.caste) return "";
  if (isAdminProfile(row) && row.subCaste) {
    return `${row.caste} (${row.subCaste})`;
  }
  return row.caste;
}

function buildTableData(
  rows: ExportableProfile[],
  adminMode: boolean
): { headers: string[]; body: string[][] } {
  const headers = adminMode
    ? [
        "Code",
        "Name",
        "Gender",
        "Age",
        "Marital Status",
        "Religion",
        "Caste",
        "Education",
        "Occupation",
        "Location",
        "Father Name",
        "Mother Name",
        "Contact Phone",
        "Mode",
        "Publish Status",
      ]
    : [
        "Code",
        "Name",
        "Gender",
        "Age",
        "Marital Status",
        "Religion",
        "Caste",
        "Education",
        "Occupation",
        "Location",
        "Mode",
      ];

  const body = rows.map((row) => {
    const base = [
      row.profileCode,
      isAdminProfile(row) ? row.fullName : row.displayName,
      row.gender,
      String(row.age),
      row.maritalStatus,
      row.religion,
      formatCaste(row),
      row.education,
      row.occupation,
      `${row.city}, ${row.state}`,
    ];

    if (adminMode && isAdminProfile(row)) {
      return [
        ...base,
        row.fatherName ?? "",
        row.motherName ?? "",
        row.contactPhone ?? "",
        row.isActive ? "Active" : "Deactive",
        row.isPublished ? "Published" : "Draft",
      ];
    }

    return [...base, row.isActive ? "Active" : "Deactive"];
  });

  return { headers, body };
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportProfiles(
  rows: ExportableProfile[],
  format: ExportFormat,
  adminMode: boolean
): Promise<void> {
  const { headers, body } = buildTableData(rows, adminMode);
  const baseName = `matrimonial-profiles-${getDateStamp()}`;

  if (format === "csv") {
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...body.map((row) => row.map(escapeCsvCell).join(",")),
    ];
    const csvContent = `\uFEFF${lines.join("\r\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerBlobDownload(blob, `${baseName}.csv`);
    return;
  }

  if (format === "excel") {
    const XLSX = await import("xlsx");
    const sheetData = [headers, ...body];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    worksheet["!cols"] = headers.map((header, colIdx) => {
      const maxLen = Math.max(
        header.length,
        ...body.map((row) => (row[colIdx] ?? "").length)
      );
      return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Profiles");
    XLSX.writeFile(workbook, `${baseName}.xlsx`);
    return;
  }

  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  doc.setFontSize(14);
  doc.setTextColor(31, 41, 55);
  doc.text("Matrimonial Profiles", 30, 34);

  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text(
    `Exported on ${new Date().toLocaleString()}  |  Total: ${rows.length}`,
    30,
    50
  );

  autoTable(doc, {
    startY: 62,
    head: [headers],
    body,
    margin: { left: 24, right: 24, bottom: 28 },
    styles: {
      fontSize: adminMode ? 6.5 : 8,
      cellPadding: 4,
      textColor: [31, 41, 55],
      lineColor: [253, 230, 138],
      lineWidth: 0.5,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [254, 240, 138],
      textColor: [31, 41, 55],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [255, 253, 242],
    },
  });

  doc.save(`${baseName}.pdf`);
}
