/** 45000 paisa becomes "NPR 450.00". Money stays in whole paisa until it is shown. */
export function formatNpr(paisa: number) {
  return 'NPR ' + (paisa / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** "1,299.50" becomes 129950 paisa. Null if it isn't an amount in rupees with at most two decimals. */
export function parseNpr(text: string) {
  const found = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.replace(/[,\s]/g, ''))
  return found ? Number(found[1]) * 100 + Number((found[2] ?? '').padEnd(2, '0')) : null
}
