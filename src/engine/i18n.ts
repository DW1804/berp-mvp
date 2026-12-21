export type Language = 'EN' | 'VI';

const copy = {
  title: ['BERP ERP Engine', 'Hệ thống ERP BERP'],
  reset: ['Reset', 'Đặt lại'],
  toggleLang: ['VI | EN', 'VI | EN'],
  language: ['Interface language', 'Ngôn ngữ giao diện'],
  badge: ['Simulation / Educational only', 'Mô phỏng / Chỉ phục vụ học tập'],
  sections: ['Sections', 'Mục điều hướng'],
  tracks: ['Tracks', 'Lộ trình'],
  simulator: ['Simulator', 'Mô phỏng'],
  assessment: ['Assessment', 'Bài tập BA'],
  warehouse: ['Warehouse', 'Kho hàng'],
  mfg: ['Manufacturing / BOM / WIP', 'Sản xuất / Định mức (BOM) / WIP'],
  costing: ['Costing / GL', 'Giá thành / Sổ cái GL'],
  seed: ['seed', 'dữ liệu mẫu'],
  warehouseDesc: ['Follow stock on hand, active reservations, available quantities, and lot expiry before issuing materials.', 'Theo dõi tồn thực tế, giữ chỗ, tồn khả dụng và hạn lô trước khi xuất vật tư.'],
  mfgDesc: ['Read the bill of materials and compare each planned component with issued stock.', 'Đọc định mức và đối chiếu vật tư dự kiến với lượng đã xuất.'],
  costingDesc: ['Compare material cost flows from raw inventory to WIP and review balanced journal lines.', 'Theo dõi chi phí vật tư từ kho vào sản phẩm dở dang và kiểm tra cân đối bút toán.'],
  onHand: ['QOH', 'Tồn thực tế'],
  available: ['Available', 'Khả dụng'],
  reserved: ['Reserved', 'Đã giữ chỗ'],
  issued: ['Issued', 'Đã xuất'],
  wip: ['WIP', 'Dở dang (WIP)'],
  warehouseToMfg: ['Warehouse → Manufacturing', 'Kho → Sản xuất'],
  inventorySnapshot: ['Inventory snapshot', 'Ảnh chụp tồn kho'],
  initial: ['Initial v1.4', 'Ban đầu v1.4'],
  postGi: ['After goods issue (GI)', 'Sau xuất kho (GI)'],
  lots: ['Lots', 'Lô hàng'],
  serialUnits: ['Serial batches', 'Lô số sê-ri'],
  reservation: ['Reservation', 'Giữ chỗ'],
  consume: ['Consume', 'Sử dụng giữ chỗ'],
  release: ['Release', 'Giải phóng giữ chỗ'],
  reservationDesc: ['Reservation actions reflect the simulated hold in availability without posting a stock movement or journal entry.', 'Giữ chỗ làm thay đổi lượng khả dụng trong mô phỏng, không ghi biến động kho hay bút toán.'],
  reservationFailed: ['Reservation rejected', 'Từ chối thao tác giữ chỗ'],
  reservationMissing: ['Reservation not found', 'Không tìm thấy giữ chỗ'],
  already: ['already', 'đã ở trạng thái'],
  inspector: ['Rule & Audit Inspector', 'Kiểm tra quy tắc và nhật ký'],
  guard: ['Guard', 'Quy tắc chặn'],
  contract: ['Original required_action', 'required_action nguyên gốc'],
  ordered: ['Ordered quantity', 'Số lượng đặt'],
  received: ['Received quantity', 'Số lượng nhận'],
  component: ['Component', 'Vật tư thành phần'],
  chooseComponent: ['Choose a component', 'Chọn vật tư thành phần'],
  scrapQuantity: ['Scrap quantity', 'Số lượng phế phẩm'],
  scrapReason: ['Scrap reason', 'Lý do phế phẩm'],
  approved: ['Manager approved', 'Quản lý đã duyệt'],
  period: ['Period', 'Kỳ'],
  stock: ['Stock', 'Tồn kho'],
  quantity: ['Quantity to issue', 'Số lượng cần xuất'],
  reservationForGi: ['Reservation for goods issue', 'Giữ chỗ cho phiếu xuất kho'],
  none: ['None', 'Không có'],
  giLot: ['Goods issue lot', 'Lô xuất kho'],
  expires: ['expires', 'hết hạn'],
  evaluate: ['Evaluate guard', 'Chạy kiểm tra quy tắc'],
  audit: ['Audit history', 'Nhật ký kiểm tra'],
  glPreview: ['GL Preview', 'Xem trước sổ cái GL'],
  glDesc: ['Educational preview using the cost layers recorded in the work order. STD uses an illustrative 95% of actual cost.', 'Mô phỏng theo lớp giá trong lệnh sản xuất. STD minh họa định mức bằng 95% chi phí thực tế.'],
  abnormalScrap: ['Illustrative abnormal scrap value (VND)', 'Giá trị phế phẩm bất thường minh họa (VND)'],
  total: ['Simulated total', 'Tổng mô phỏng'],
  debit: ['Debit', 'Nợ'],
  credit: ['Credit', 'Có'],
  account: ['Account', 'Tài khoản'],
  description: ['Description', 'Diễn giải'],
  readingBlocked: ['Read a BLOCKED result', 'Đọc kết quả BLOCKED'],
  runBlocked: ['Create a BLOCKED result in Simulator to start this exercise.', 'Hãy tạo kết quả BLOCKED trong mục Mô phỏng để bắt đầu bài tập.'],
  blockedPrompt: ['Using the current rejection, choose its guard and enter its HTTP status.', 'Dựa vào lỗi chặn hiện tại, chọn quy tắc và nhập mã HTTP tương ứng.'],
  selectGuard: ['Choose the matching guard', 'Chọn quy tắc tương ứng'],
  httpStatus: ['HTTP status', 'Mã HTTP'],
  checkBlocked: ['Check BLOCKED answer', 'Kiểm tra đáp án BLOCKED'],
  currentError: ['Current error', 'Lỗi hiện tại'],
  correct: ['Correct', 'Chính xác'],
  incorrect: ['Not quite. Review the evidence and try again.', 'Chưa đúng. Hãy xem lại bằng chứng và thử lại.'],
  reconcileGl: ['Reconcile the current journal', 'Đối chiếu bút toán hiện tại'],
  selectedMethod: ['Selected method', 'Phương pháp đã chọn'],
  reconcileDesc: ['Using the current journal, total both sides separately. Enter amounts in VND.', 'Tính riêng tổng hai vế của bút toán hiện tại. Nhập số tiền bằng VND.'],
  expectedDebit: ['Your debit total (VND)', 'Tổng Nợ bạn tính (VND)'],
  expectedCredit: ['Your credit total (VND)', 'Tổng Có bạn tính (VND)'],
  checkGl: ['Check journal totals', 'Kiểm tra tổng bút toán'],
  checklist: ['Fit-Gap / UAT checklist', 'Danh sách Fit-Gap / UAT'],
  checklistDesc: ['These checks record your simulated review only, not human UAT sign-off.', 'Các mục này chỉ ghi nhận tự kiểm trong mô phỏng, không thay cho UAT với người dùng thật.'],
  evidence: ['Current evidence', 'Bằng chứng hiện tại'],
  missingEvidence: ['No evidence yet', 'Chưa có bằng chứng'],
  reviewBlocked: ['Review a blocked transaction', 'Kiểm tra một giao dịch bị chặn'],
  reviewGl: ['Review a balanced journal', 'Kiểm tra một bút toán cân đối'],
  reviewReservation: ['Review a reservation transition', 'Kiểm tra một lần chuyển trạng thái giữ chỗ'],
  reviewInventory: ['Review the inventory snapshot', 'Kiểm tra ảnh chụp tồn kho'],
  decision: ['Fit/Gap decision', 'Kết luận Fit/Gap'],
  pending: ['Not assessed', 'Chưa đánh giá'],
  notes: ['Review notes', 'Ghi chú đánh giá'],
  balanced: ['Balanced', 'Cân đối'],
  unbalanced: ['Unbalanced', 'Không cân đối'],
  ec1: ['Keep the PO partial; adjust permitted tolerance or create a backorder/purchase return.', 'Giữ PO ở trạng thái nhận một phần; kiểm tra dung sai hoặc lập đơn giao tiếp/trả hàng.'],
  ec2: ['Specify the component, enter a scrap reason, and obtain manager approval before reissuing.', 'Chọn vật tư thành phần, nhập lý do phế phẩm và xin quản lý duyệt trước khi cấp bù.'],
  ec3: ['Do not edit a closed order or locked period; use a rework order or an adjustment in an open period.', 'Không sửa lệnh đã đóng hoặc kỳ đã khóa; lập lệnh làm lại hoặc phiếu điều chỉnh trong kỳ mở.'],
  ec4: ['Check draft receipts, release expired holds, or replenish available stock before posting the goods issue.', 'Kiểm tra phiếu nhập nháp, giải phóng giữ chỗ hết hạn hoặc bổ sung tồn khả dụng trước khi xuất kho.'],
  ec5: ['Do not issue the expired lot for production; transfer it to the scrap warehouse or adjust it out.', 'Không xuất lô hết hạn cho sản xuất; chuyển sang kho phế phẩm hoặc lập phiếu điều chỉnh hủy lô.'],
  guardPassed: ['No blocking rule triggered.', 'Không có quy tắc chặn giao dịch.'],
  acct1521: ['Raw material inventory', 'Tồn kho nguyên vật liệu'],
  acct1522: ['Consumables', 'Vật tư tiêu hao'],
  acct1531: ['Supplies (legacy)', 'Công cụ dụng cụ (cũ)'],
  acct1541: ['Work in progress', 'Chi phí sản xuất dở dang'],
  acct1551: ['Finished goods', 'Thành phẩm'],
  acct6321: ['Cost variance', 'Chênh lệch giá vốn'],
  acct1381: ['Pending claim', 'Tài sản thiếu chờ xử lý'],
  acct811: ['Other expense', 'Chi phí khác'],
  acctAvgD: ['Issue Raw Materials to WIP (Weighted Average Costing)', 'Xuất nguyên vật liệu vào WIP (bình quân gia quyền)'],
  acctAvgC: ['Credit Raw Materials Inventory (AVG)', 'Ghi Có tồn kho nguyên vật liệu (AVG)'],
  acctStdD: ['Issue Raw Materials to WIP (Standard Costing)', 'Xuất nguyên vật liệu vào WIP (giá thành định mức)'],
  acctStdV: ['Material Cost Variance (Standard vs Actual)', 'Chênh lệch chi phí vật tư (định mức so với thực tế)'],
  acctStdC: ['Credit Raw Materials Inventory at Actual', 'Ghi Có tồn kho theo chi phí thực tế'],
  acctFifoD: ['Issue Raw Materials to WIP (First-In, First-Out Cost Layer)', 'Xuất nguyên vật liệu vào WIP (lớp giá nhập trước xuất trước)'],
  acctFifoC: ['Credit Raw Materials Inventory (FIFO Layers)', 'Ghi Có tồn kho nguyên vật liệu (lớp giá FIFO)'],
  acct811D: ['Recognize Scrap / Abnormal Loss to Other Expense (Account 811)', 'Ghi nhận phế phẩm hoặc hao hụt bất thường vào chi phí khác (811)'],
  acct811C: ['Credit WIP for Abnormal Scrap Loss', 'Ghi Có WIP cho hao hụt phế phẩm bất thường'],
} as const satisfies Record<string, readonly [string, string]>;

export type MessageKey = keyof typeof copy;
const keys = Object.keys(copy) as MessageKey[];
const dictionary = (index: 0 | 1) =>
  Object.fromEntries(keys.map(key => [key, copy[key][index]])) as Record<MessageKey, string>;
export const dictionaries = { EN: dictionary(0), VI: dictionary(1) };

export function t(lang: Language, key: MessageKey): string {
  return dictionaries[lang][key];
}

export function displayAction(lang: Language, result: { passed?: boolean; guard_id: string; required_action: string }): string {
  if (result.passed) return t(lang, 'guardPassed');
  const guardActions: Readonly<Record<string, MessageKey>> = {
    'EC-01': 'ec1', 'EC-02': 'ec2', 'EC-03': 'ec3', 'EC-04': 'ec4', 'EC-05': 'ec5',
  };
  const key = guardActions[result.guard_id];
  return key ? t(lang, key) : result.required_action;
}

export function accountName(lang: Language, account: string): string {
  const accounts: Readonly<Record<string, MessageKey>> = {
    '1521': 'acct1521', '1522': 'acct1522', '1531': 'acct1531', '1541': 'acct1541',
    '1551': 'acct1551', '6321': 'acct6321', '1381': 'acct1381', '811': 'acct811',
  };
  const key = accounts[account];
  return key ? t(lang, key) : account;
}

const journalKeys = ['acctAvgD', 'acctAvgC', 'acctStdD', 'acctStdV', 'acctStdC', 'acctFifoD', 'acctFifoC', 'acct811D', 'acct811C'] as const;

export function journalDescription(lang: Language, description: string): string {
  const key = journalKeys.find(item => t('EN', item) === description);
  return key ? t(lang, key) : description;
}

export const formatMoney = (lang: Language, amount: number): string =>
  amount.toLocaleString(lang === 'VI' ? 'vi-VN' : 'en-US');
