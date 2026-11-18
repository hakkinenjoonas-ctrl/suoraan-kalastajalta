export function getCatchLabelPublicLotCode(batchId, catchDate) {
  const normalizedBatchId = String(batchId || "").trim();
  const normalizedDate = String(catchDate || "").replace(/[^0-9]/g, "");
  const datePart = normalizedDate.length >= 8 ? normalizedDate.slice(2, 8) : "000000";
  const sequenceMatch = normalizedBatchId.match(/-(\d+)$/);
  if (sequenceMatch) {
    return `L${datePart}-${String(sequenceMatch[1]).padStart(3, "0")}`;
  }

  let hash = 0;
  for (let index = 0; index < normalizedBatchId.length; index += 1) {
    hash = ((hash * 31) + normalizedBatchId.charCodeAt(index)) >>> 0;
  }
  return `L${datePart}-${hash.toString(36).toUpperCase().padStart(5, "0").slice(-5)}`;
}
