import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "@/styles/onboarding-tour.css";

export const TOUR_STORAGE_PREFIX = "moniq_tour_done_v2:";

function tourKey(pathname: string) {
  return `${TOUR_STORAGE_PREFIX}${pathname}`;
}

export function hasSeenPageTour(pathname: string): boolean {
  try {
    return localStorage.getItem(tourKey(pathname)) === "true";
  } catch {
    return true;
  }
}

function markPageTourDone(pathname: string) {
  try {
    localStorage.setItem(tourKey(pathname), "true");
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

const HELP_STEP: DriveStep = {
  element: '[data-tour="help-button"]',
  popover: {
    title: "Xem lại hướng dẫn bất cứ lúc nào",
    description:
      "Khi chuyển sang trang khác, bấm nút dấu ? này để xem hướng dẫn riêng của đúng trang đó.",
    side: "bottom",
    align: "end",
  },
};

const DASHBOARD_STEPS: DriveStep[] = [
  {
    popover: {
      title: "1. Chào mừng đến với MoniQ",
      description:
        "MoniQ giúp bạn quản lý thu chi, ngân sách, chia tiền nhóm và phân tích bằng AI. Mỗi trang đều có hướng dẫn riêng khi bạn ghé vào lần đầu.",
    },
  },
  {
    element: '[data-tour="dash-stats"]',
    popover: {
      title: "2. Tổng quan số liệu tháng",
      description:
        "Hiển thị Tổng tài sản, Tổng thu, Tổng chi và Tiết kiệm trong tháng hiện tại để bạn nắm nhanh tình hình.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="dash-ai-health"]',
    popover: {
      title: "2. Sức khỏe tài chính & AI chủ động",
      description:
        "Xem điểm sức khỏe tài chính theo 5 tiêu chí hoặc bấm “Hỏi AI ngay” để AI phân tích chi tiêu bất thường.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="dash-charts"]',
    popover: {
      title: "2. Biểu đồ dòng tiền & cơ cấu chi",
      description:
        "So sánh Thu – Chi qua các tháng và biết danh mục nào đang chiếm tỷ trọng lớn nhất.",
      side: "top",
      align: "center",
    },
  },
  {
    element: '[data-tour="dash-recent"]',
    popover: {
      title: "2. Giao dịch gần đây & ngân sách",
      description:
        "Theo dõi nhanh các khoản thu chi mới nhất và tiến độ hạn mức từng danh mục.",
      side: "top",
      align: "center",
    },
  },
  {
    element: '[data-tour="nav-wallets"]',
    popover: {
      title: "3. Bắt đầu bằng việc Tạo ví",
      description:
        "Bấm vào “Ví của tôi” để tạo ví Tiền mặt, Ngân hàng hoặc Ví điện tử. Khi vào trang Ví, hướng dẫn riêng sẽ chỉ chi tiết từng ô cần điền.",
      side: "right",
      align: "center",
    },
  },
  {
    element: '[data-tour="nav-transactions"]',
    popover: {
      title: "4. Ghi nhận giao dịch",
      description:
        "Vào “Giao dịch” để thêm Thu / Chi / Chuyển tiền. Trang đó cũng có hướng dẫn riêng cho bộ lọc, lịch tài chính và xuất Excel.",
      side: "right",
      align: "center",
    },
  },
  {
    element: '[data-tour="nav-budgets"]',
    popover: {
      title: "5. Các chức năng khác",
      description:
        "Khám phá thêm Ngân sách, Giao dịch định kỳ, Tiết kiệm, Sổ nợ, Báo cáo, Chi tiêu nhóm, Trợ lý MoniQ AI và Thùng rác ngay ở thanh menu này.",
      side: "right",
      align: "center",
    },
  },
  HELP_STEP,
];

const WALLETS_STEPS: DriveStep[] = [
  {
    element: '[data-tour="wallet-total"]',
    popover: {
      title: "Tổng số dư ví",
      description:
        "Cộng dồn số dư của tất cả ví đang bật “Tính vào tổng”. Bạn có thể bấm biểu tượng con mắt để ẩn/hiện số tiền.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="wallet-add"]',
    popover: {
      title: "Cách tạo ví & điền thông tin",
      description:
        "Bấm nút “+ Thêm ví” rồi điền lần lượt:\n• Tên ví: dễ nhớ (VD: Tiền mặt, Vietcombank, MoMo).\n• Loại ví: Tiền mặt, Ngân hàng, Ví điện tử, Tín dụng hoặc Tiết kiệm.\n• Số dư ban đầu: số tiền thực tế đang có (có thể để 0 đ).\n• Tính vào tổng: bật để cộng vào Tổng tài sản.\n→ Bấm “Tạo ví” để lưu.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: '[data-tour="wallet-toolbar"]',
    popover: {
      title: "Lọc & tìm kiếm ví",
      description:
        "Lọc nhanh theo loại ví hoặc gõ tên ví để tìm khi bạn có nhiều tài khoản.",
      side: "bottom",
      align: "center",
    },
  },
  HELP_STEP,
];

const TRANSACTIONS_STEPS: DriveStep[] = [
  {
    element: '[data-tour="tx-summary"]',
    popover: {
      title: "Tổng kết Thu – Chi tháng",
      description:
        "Hiển thị tổng thu, tổng chi và mức chênh lệch trong tháng hiện tại, tự cập nhật mỗi khi thêm/xóa giao dịch.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="tx-view"]',
    popover: {
      title: "Chế độ xem Danh sách / Lịch",
      description:
        "Chuyển qua “Lịch tài chính” để nhìn tổng thu chi từng ngày trong tháng trực quan hơn.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="tx-add"]',
    popover: {
      title: "Cách tạo giao dịch mới",
      description:
        "Bấm “+ Thêm giao dịch” → chọn Chi tiêu / Thu nhập / Chuyển tiền → nhập số tiền, ví, danh mục, ngày giờ và ghi chú → bấm Lưu.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: '[data-tour="tx-export"]',
    popover: {
      title: "Xuất Excel & Thùng rác",
      description:
        "Bạn có thể xuất sao kê ra file Excel hoặc mở nhanh Thùng rác giao dịch để khôi phục khoản vừa xóa.",
      side: "left",
      align: "center",
    },
  },
  HELP_STEP,
];

const BUDGETS_STEPS: DriveStep[] = [
  {
    element: '[data-tour="budget-month"]',
    popover: {
      title: "Chuyển tháng nhanh",
      description:
        "Bấm ‹ hoặc › để xem và quản lý hạn mức ngân sách của từng tháng.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="budget-summary"]',
    popover: {
      title: "Tổng quan tiến độ ngân sách",
      description:
        "Xem Tổng ngân sách → Đã chi tiêu → Còn lại / Vượt mức cùng thanh tiến độ tổng của cả tháng.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="budget-filters"]',
    popover: {
      title: "Lọc nhanh theo trạng thái",
      description:
        "Bấm chip Vượt mức, Sắp vượt hoặc An toàn để tìm nhanh danh mục cần kiểm soát.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="budget-add"]',
    popover: {
      title: "Tạo ngân sách mới",
      description:
        "Chọn danh mục chi tiêu, đặt hạn mức tiền và tháng áp dụng. Hệ thống tự cảnh báo từ 80% trở lên.",
      side: "bottom",
      align: "end",
    },
  },
  HELP_STEP,
];

const RECURRING_STEPS: DriveStep[] = [
  {
    element: '[data-tour="rec-kpi"]',
    popover: {
      title: "Tổng quan lịch định kỳ",
      description:
        "Xem số lịch đang bật, khoản sắp đến hạn trong 7 ngày và ước tính tổng thu/chi cố định mỗi tháng.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="rec-filters"]',
    popover: {
      title: "Lọc & tìm lịch lặp lại",
      description:
        "Lọc theo Thu / Chi / Chuyển tiền, trạng thái hoạt động hoặc tìm nhanh theo tên lịch, ví.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="rec-add"]',
    popover: {
      title: "Tạo lịch tự động",
      description:
        "Dùng cho tiền thuê nhà, lương hàng tháng, gói đăng ký… Bạn có thể tạm dừng/bật lại ngay trên từng dòng.",
      side: "bottom",
      align: "end",
    },
  },
  HELP_STEP,
];

const TRASH_STEPS: DriveStep[] = [
  {
    element: '[data-tour="trash-tabs"]',
    popover: {
      title: "Thùng rác tổng hợp 5 loại",
      description:
        "Chuyển qua lại giữa Giao dịch, Ví, Ngân sách, Danh mục cá nhân và Định kỳ để khôi phục hoặc xóa vĩnh viễn.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="trash-refresh"]',
    popover: {
      title: "Làm mới dữ liệu",
      description:
        "Trang tự lưu cache để mở lại không bị giật loading. Bấm Làm mới khi cần đồng bộ tức thì.",
      side: "bottom",
      align: "end",
    },
  },
  HELP_STEP,
];

const GENERIC_STEPS: DriveStep[] = [
  {
    element: '[data-tour="nav-wallets"]',
    popover: {
      title: "Điều hướng nhanh",
      description:
        "Dùng thanh menu bên trái để chuyển giữa Ví của tôi, Giao dịch, Danh mục và các công cụ kế hoạch tài chính.",
      side: "right",
      align: "center",
    },
  },
  {
    element: '[data-tour="nav-ai-assistant"]',
    popover: {
      title: "Trợ lý MoniQ AI",
      description:
        "Bất cứ khi nào cần ghi nhanh giao dịch, quét hóa đơn hoặc hỏi phân tích chi tiêu, hãy mở Trợ lý MoniQ AI.",
      side: "right",
      align: "center",
    },
  },
  HELP_STEP,
];

const REPORTS_STEPS: DriveStep[] = [
  {
    element: '[data-tour="report-nav"]',
    popover: {
      title: "4 chế độ báo cáo & phân tích",
      description:
        "Chuyển nhanh giữa Tổng quan (so sánh 2 kỳ), Dự báo dòng tiền, Sức khỏe tài chính (chấm điểm 5 tiêu chí) và Tổng kết tháng.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="report-period"]',
    popover: {
      title: "Chọn & đổi nhanh 2 kỳ đối chiếu",
      description:
        "Chọn tháng báo cáo và tháng muốn so sánh; bấm nút mũi tên hai chiều ở giữa để đảo nhanh 2 kỳ.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: '[data-tour="report-export"]',
    popover: {
      title: "Xuất báo cáo Excel",
      description:
        "Tải toàn bộ giao dịch của kỳ báo cáo đang chọn về file Excel (.xlsx) chỉ với 1 lần bấm.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: '[data-tour="report-categories"]',
    popover: {
      title: "Đối chiếu chi tiêu theo danh mục",
      description:
        "Xem biểu đồ và bảng chênh lệch từng danh mục giữa 2 kỳ, có thể gõ tên để lọc nhanh.",
      side: "top",
      align: "center",
    },
  },
  HELP_STEP,
];

const PAGE_TOURS: Record<string, DriveStep[]> = {
  "/": DASHBOARD_STEPS,
  "/wallets": WALLETS_STEPS,
  "/transactions": TRANSACTIONS_STEPS,
  "/budgets": BUDGETS_STEPS,
  "/recurring-transactions": RECURRING_STEPS,
  "/debts": [],
  "/reports": REPORTS_STEPS,
  "/trash": TRASH_STEPS,
};

function isElementVisible(selector: string): boolean {
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function hasDedicatedTour(pathname: string): boolean {
  return pathname in PAGE_TOURS;
}

function clickToOpenThenNext(
  tour: ReturnType<typeof driver>,
  triggerSelector: string,
  dialogFieldSelector: string
) {
  const triggerBtn = document.querySelector<HTMLButtonElement>(triggerSelector);
  const dialogOpen = document.querySelector(dialogFieldSelector);
  if (!dialogOpen && triggerBtn) {
    triggerBtn.click();
    window.setTimeout(() => {
      tour.moveNext();
    }, 260);
    return;
  }
  tour.moveNext();
}

function createTourInstance(pathname: string, markDone: boolean, steps: DriveStep[]) {
  return driver({
    showProgress: true,
    animate: true,
    smoothScroll: true,
    allowClose: true,
    overlayOpacity: 0.55,
    popoverClass: "moniq-tour-popover",
    nextBtnText: "Tiếp →",
    prevBtnText: "← Quay lại",
    doneBtnText: "Hoàn tất",
    progressText: "Bước {{current}} / {{total}}",
    onDestroyed: () => {
      if (markDone) {
        markPageTourDone(pathname);
      }
    },
    steps,
  });
}

function startWalletsLiveTour(markDone: boolean) {
  const tour = createTourInstance("/wallets", markDone, [
    {
      element: '[data-tour="wallet-total"]',
      popover: {
        title: "Tổng số dư ví",
        description:
          "Cộng dồn số dư của tất cả ví đang bật “Tính vào tổng”. Bạn có thể bấm biểu tượng con mắt để ẩn/hiện số tiền.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="wallet-add"]',
      popover: {
        title: "Bấm “+ Thêm ví”",
        description:
          "Bấm “Tiếp →” để hệ thống tự mở hộp thoại tạo ví mới và hướng dẫn trực tiếp từng ô cần điền!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickToOpenThenNext(tour, '[data-tour="wallet-add"]', '[data-tour="wallet-field-name"]'),
      },
    },
    {
      element: '[data-tour="wallet-field-name"]',
      popover: {
        title: "Bước 1: Nhập tên ví",
        description:
          "Đặt tên dễ phân biệt để ghi giao dịch nhanh (VD: Tiền mặt, Vietcombank, MoMo, Ví ăn uống…).",
        side: "right",
        align: "start",
      },
    },
    {
      element: '[data-tour="wallet-field-type"]',
      popover: {
        title: "Bước 2: Chọn loại ví",
        description:
          "Chọn đúng loại: Tiền mặt, Tài khoản ngân hàng, Ví điện tử, Sổ tiết kiệm hoặc Thẻ tín dụng.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="wallet-field-balance"]',
      popover: {
        title: "Bước 3: Số dư ban đầu",
        description:
          "Nhập số tiền thực tế hiện có trong ví (có thể để 0 đ nếu ví mới tạo chưa có tiền).",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="wallet-field-include"]',
      popover: {
        title: "Bước 4: Tính vào tổng tài sản",
        description:
          "Bật nếu muốn cộng số dư ví này vào Tổng tài sản trên trang Tổng quan. Nên tắt với ví không muốn tính chung.",
        side: "top",
        align: "center",
      },
    },
    {
      element: '[data-tour="wallet-field-submit"]',
      popover: {
        title: "Bước 5: Bấm “Tạo ví”",
        description:
          "Kiểm tra lại thông tin rồi bấm “Tạo ví” để lưu. Bạn cũng có thể bấm Hoàn tất để tự điền ngay.",
        side: "top",
        align: "end",
      },
    },
  ]);

  tour.drive();
}

function startTransactionsLiveTour(markDone: boolean) {
  const tour = createTourInstance("/transactions", markDone, [
    {
      element: '[data-tour="tx-summary"]',
      popover: {
        title: "Tổng kết Thu – Chi tháng",
        description:
          "Hiển thị tổng thu, tổng chi và mức chênh lệch trong tháng hiện tại, tự cập nhật mỗi khi thêm/xóa giao dịch.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-view"]',
      popover: {
        title: "Chế độ xem Danh sách / Lịch",
        description:
          "Chuyển qua “Lịch tài chính” để nhìn tổng thu chi từng ngày trong tháng trực quan hơn.",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="tx-add"]',
      popover: {
        title: "Bấm “+ Thêm giao dịch”",
        description:
          "Bấm “Tiếp →” để hệ thống tự mở hộp thoại thêm giao dịch và hướng dẫn từng bước!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickToOpenThenNext(tour, '[data-tour="tx-add"]', '[data-tour="tx-ai-quickfill"]'),
      },
    },
    {
      element: '[data-tour="tx-ai-quickfill"]',
      popover: {
        title: "Mẹo nhanh: Điền tự động bằng AI",
        description:
          "Gõ một câu tự nhiên (VD: “ăn phở bò 55k hôm qua”) hoặc bấm “Quét hóa đơn” để AI tự điền sẵn số tiền, ví, danh mục và ngày giờ cho bạn!",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-field-tabs"]',
      popover: {
        title: "Bước 1: Chọn loại giao dịch",
        description:
          "Chọn Thu nhập (tiền vào), Chi tiêu (tiền ra) hoặc Chuyển tiền nội bộ giữa 2 ví.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-field-amount"]',
      popover: {
        title: "Bước 2: Nhập số tiền",
        description:
          "Nhập số tiền thực tế của giao dịch (đơn vị VNĐ). Số dư ví sẽ tự động cập nhật sau khi lưu.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-field-wallet-cat"]',
      popover: {
        title: "Bước 3: Chọn ví & danh mục",
        description:
          "Chọn ví thanh toán và danh mục phù hợp (hoặc ví nhận nếu đang chuyển tiền nội bộ).",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-field-date"]',
      popover: {
        title: "Bước 4: Chọn ngày giờ",
        description:
          "Mặc định là thời điểm hiện tại. Bạn có thể chỉnh lại đúng ngày giờ giao dịch đã diễn ra.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="tx-field-submit"]',
      popover: {
        title: "Bước 5: Bấm “Lưu giao dịch”",
        description:
          "Kiểm tra lại thông tin rồi bấm Lưu để ghi vào sổ thu chi. Mẹo: bạn cũng có thể dùng Trợ lý MoniQ AI để quét ảnh hóa đơn!",
        side: "top",
        align: "end",
      },
    },
  ]);

  tour.drive();
}

function startBudgetsLiveTour(markDone: boolean) {
  const tour = createTourInstance("/budgets", markDone, [
    {
      element: '[data-tour="budget-month"]',
      popover: {
        title: "Chuyển tháng nhanh",
        description:
          "Bấm ‹ hoặc › để xem và quản lý hạn mức ngân sách của từng tháng.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="budget-summary"]',
      popover: {
        title: "Tổng quan tiến độ ngân sách",
        description:
          "Xem Tổng ngân sách → Đã chi tiêu → Còn lại / Vượt mức cùng thanh tiến độ tổng của cả tháng.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="budget-add"]',
      popover: {
        title: "Bấm “+ Tạo ngân sách”",
        description:
          "Bấm “Tiếp →” để hệ thống tự mở hộp thoại tạo ngân sách và hướng dẫn từng ô!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickToOpenThenNext(tour, '[data-tour="budget-add"]', '[data-tour="budget-field-category"]'),
      },
    },
    {
      element: '[data-tour="budget-field-category"]',
      popover: {
        title: "Bước 1: Chọn danh mục chi",
        description:
          "Chọn danh mục muốn kiểm soát chi tiêu (VD: Ăn uống, Di chuyển, Mua sắm…).",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="budget-field-amount"]',
      popover: {
        title: "Bước 2: Đặt hạn mức tháng",
        description:
          "Nhập số tiền tối đa bạn muốn chi cho danh mục này. Hệ thống tự cảnh báo từ 80% trở lên.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="budget-field-period"]',
      popover: {
        title: "Bước 3: Chọn tháng áp dụng",
        description:
          "Mặc định là tháng hiện tại; bạn có thể lập sẵn kế hoạch cho các tháng sắp tới.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="budget-field-submit"]',
      popover: {
        title: "Bước 4: Bấm “Hoàn tất”",
        description:
          "Bấm Hoàn tất để lưu ngân sách và bắt đầu theo dõi tự động.",
        side: "top",
        align: "end",
      },
    },
  ]);

  tour.drive();
}

function startRecurringLiveTour(markDone: boolean) {
  const tour = createTourInstance("/recurring-transactions", markDone, [
    {
      element: '[data-tour="rec-kpi"]',
      popover: {
        title: "Tổng quan lịch định kỳ",
        description:
          "Xem số lịch đang bật, khoản sắp đến hạn trong 7 ngày và ước tính tổng thu/chi cố định mỗi tháng.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="rec-add"]',
      popover: {
        title: "Bấm “+ Tạo lịch định kỳ”",
        description:
          "Bấm “Tiếp →” để hệ thống tự mở hộp thoại tạo lịch và hướng dẫn từng ô!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickToOpenThenNext(tour, '[data-tour="rec-add"]', '[data-tour="rec-field-type"]'),
      },
    },
    {
      element: '[data-tour="rec-field-type"]',
      popover: {
        title: "Bước 1: Chọn loại giao dịch",
        description:
          "Chọn Chi tiêu (tiền nhà, điện nước…), Thu nhập (lương…) hoặc Chuyển tiền tiết kiệm định kỳ.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="rec-field-amount"]',
      popover: {
        title: "Bước 2: Nhập số tiền mỗi kỳ",
        description:
          "Điền số tiền cố định sẽ được lặp lại theo từng kỳ đã chọn.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="rec-field-frequency"]',
      popover: {
        title: "Bước 3: Chọn tần suất lặp",
        description:
          "Hàng ngày, Hàng tuần, Mỗi 2 tuần, Hàng tháng, Hàng quý hoặc Hàng năm.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="rec-field-start"]',
      popover: {
        title: "Bước 4: Ngày bắt đầu & nhắc trước",
        description:
          "Chọn ngày bắt đầu chạy lần đầu, có thể đặt thêm ngày kết thúc và số ngày nhắc trước.",
        side: "right",
        align: "center",
      },
    },
  ]);

  tour.drive();
}

function startDebtsLiveTour(markDone: boolean) {
  const tour = createTourInstance("/debts", markDone, [
    {
      element: '[data-tour="debt-tabs"]',
      popover: {
        title: "Quản lý nợ 2 chiều",
        description:
          "Chuyển giữa 3 mục: Bạn cần trả (khoản đi vay / thẻ tín dụng), Đã tất toán và Người khác cần trả (khoản bạn cho vay).",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="debt-filters"]',
      popover: {
        title: "Lọc & tìm khoản nợ",
        description:
          "Lọc nhanh theo nhóm Bạn bè, Ngân hàng, Tín dụng, Khác hoặc tìm theo tên khoản nợ / bên cho vay.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="debt-add"]',
      popover: {
        title: "Bấm “+ Thêm khoản nợ”",
        description:
          "Bấm “Tiếp →” để hệ thống tự mở hộp thoại thêm khoản nợ và hướng dẫn trực tiếp từng ô!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickToOpenThenNext(tour, '[data-tour="debt-add"]', '[data-tour="debt-field-type"]'),
      },
    },
    {
      element: '[data-tour="debt-field-type"]',
      popover: {
        title: "Bước 1: Chọn loại khoản nợ",
        description:
          "Chọn Khoản vay cố định (vay bạn bè, trả góp…) hoặc Hạn mức tín dụng (thẻ tín dụng).",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="debt-field-name"]',
      popover: {
        title: "Bước 2: Tên khoản nợ & bên cho vay",
        description:
          "Ghi tên dễ nhớ (VD: Vay mua laptop) và tên người/ngân hàng cho vay.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="debt-field-amounts"]',
      popover: {
        title: "Bước 3: Tiền gốc, lãi suất & hạn",
        description:
          "Điền số tiền gốc/hạn mức, dư nợ ban đầu nếu đã trả bớt trước đó, lãi suất (%/năm) và hạn tất toán.",
        side: "right",
        align: "center",
      },
    },
    {
      element: '[data-tour="debt-field-monthly"]',
      popover: {
        title: "Bước 4: Nghĩa vụ trả mỗi tháng",
        description:
          "Rất nên điền để hệ thống tính chính xác điểm Quản lý nợ (Sức khỏe tài chính) và Dự báo dòng tiền!",
        side: "top",
        align: "center",
      },
    },
  ]);

  tour.drive();
}

function clickTabThenNext(
  tour: ReturnType<typeof driver>,
  tabSelector: string,
  targetSelector: string
) {
  const tabBtn = document.querySelector<HTMLButtonElement>(tabSelector);
  if (tabBtn && tabBtn.getAttribute("aria-pressed") !== "true") {
    tabBtn.click();
    let attempts = 0;
    const wait = () => {
      attempts += 1;
      if (isElementVisible(targetSelector) || attempts >= 10) {
        tour.moveNext();
        return;
      }
      window.setTimeout(wait, 120);
    };
    window.setTimeout(wait, 180);
    return;
  }
  tour.moveNext();
}

function startReportsLiveTour(markDone: boolean) {
  const tour = createTourInstance("/reports", markDone, [
    // Tab 1: Tổng quan
    {
      element: '[data-tour="report-nav"]',
      popover: {
        title: "4 phần trong Báo cáo",
        description:
          "Gồm: Tổng quan, Dự báo dòng tiền, Sức khỏe tài chính và Tổng kết tháng. Bấm “Tiếp →” để hệ thống tự đi lần lượt qua cả 4 phần!",
        side: "bottom",
        align: "start",
        onNextClick: () =>
          clickTabThenNext(tour, '[data-tour="report-tab-overview"]', '[data-tour="report-period"]'),
      },
    },
    {
      element: '[data-tour="report-period"]',
      popover: {
        title: "1. Tổng quan — Chọn 2 kỳ so sánh",
        description:
          "Chọn tháng báo cáo và tháng đối chiếu; bấm nút mũi tên hai chiều ở giữa để đảo nhanh 2 kỳ.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="report-export"]',
      popover: {
        title: "1. Tổng quan — Xuất Excel",
        description:
          "Tải toàn bộ giao dịch của kỳ báo cáo đang chọn về file Excel (.xlsx) chỉ với 1 lần bấm.",
        side: "bottom",
        align: "end",
      },
    },
    {
      element: '[data-tour="report-categories"]',
      popover: {
        title: "1. Tổng quan — Chi tiêu theo danh mục",
        description:
          "Đối chiếu số tiền và mức chênh lệch từng danh mục giữa 2 kỳ. Bấm “Tiếp →” để chuyển sang Dự báo dòng tiền!",
        side: "top",
        align: "center",
        onNextClick: () =>
          clickTabThenNext(tour, '[data-tour="report-tab-forecast"]', '[data-tour="forecast-actions"]'),
      },
    },
    // Tab 2: Dự báo dòng tiền
    {
      element: '[data-tour="forecast-actions"]',
      popover: {
        title: "2. Dự báo — Mô phỏng & Tùy chỉnh",
        description:
          "Thử hỏi giả định “nếu mua món X giá Y triệu thì số dư còn bao nhiêu?” bằng nút Mô phỏng khoản chi, hoặc đặt mức dự phòng tối thiểu ở Tùy chỉnh.",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="forecast-days"]',
      popover: {
        title: "2. Dự báo — Chọn kỳ 7 / 30 / 90 ngày",
        description:
          "Chuyển nhanh khoảng thời gian dự báo để phát hiện sớm ngày có nguy cơ thiếu hụt số dư. Bấm “Tiếp →” để chuyển sang Sức khỏe tài chính!",
        side: "bottom",
        align: "start",
        onNextClick: () =>
          clickTabThenNext(tour, '[data-tour="report-tab-health"]', '[data-tour="health-actions"]'),
      },
    },
    // Tab 3: Sức khỏe tài chính
    {
      element: '[data-tour="health-actions"]',
      popover: {
        title: "3. Sức khỏe tài chính — 5 tiêu chí",
        description:
          "Chấm điểm tự động (Tiết kiệm, Kiểm soát chi, Quản lý nợ, Dự phòng, Ngân sách). Bấm “Cách tính điểm” để xem công thức minh bạch hoặc “Nhờ AI phân tích” để nhận gợi ý cải thiện. Bấm “Tiếp →” để xem Tổng kết tháng!",
        side: "bottom",
        align: "end",
        onNextClick: () =>
          clickTabThenNext(tour, '[data-tour="report-tab-monthly"]', '[data-tour="monthly-header"]'),
      },
    },
    // Tab 4: Tổng kết tháng
    {
      element: '[data-tour="monthly-header"]',
      popover: {
        title: "4. Tổng kết tháng tự động",
        description:
          "Xem lại bản chốt kỳ cuối tháng (Tổng thu, Tổng chi, Chênh lệch, danh mục tăng mạnh nhất & khoản chi bất thường). Nếu đã có kỳ chốt, bạn có thể đổi tháng ở góc phải.",
        side: "bottom",
        align: "center",
      },
    },
    HELP_STEP,
  ]);

  tour.drive();
}

export function startMoniqTour(pathname = "/", markDone = true) {
  if (pathname === "/wallets") {
    startWalletsLiveTour(markDone);
    return;
  }
  if (pathname === "/debts") {
    startDebtsLiveTour(markDone);
    return;
  }
  if (pathname === "/reports") {
    startReportsLiveTour(markDone);
    return;
  }
  if (pathname === "/transactions") {
    startTransactionsLiveTour(markDone);
    return;
  }
  if (pathname === "/budgets") {
    startBudgetsLiveTour(markDone);
    return;
  }
  if (pathname === "/recurring-transactions") {
    startRecurringLiveTour(markDone);
    return;
  }

  const rawSteps = PAGE_TOURS[pathname] ?? GENERIC_STEPS;
  const steps = rawSteps.filter((step) => {
    if (!step.element || typeof step.element !== "string") return true;
    return isElementVisible(step.element);
  });

  if (steps.length === 0) return;

  createTourInstance(pathname, markDone, steps).drive();
}
