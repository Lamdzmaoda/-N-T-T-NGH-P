const fs = require('fs');

const FN = (file, name, lines, summary, tags, complexity, exported) => ({
  id: `function:${file}:${name}`,
  type: 'function',
  name,
  filePath: file,
  lineRange: lines,
  summary,
  tags,
  complexity,
  _exported: exported !== false,
});

const F = (file, name, summary, tags, complexity, languageNotes) => ({
  id: `file:${file}`,
  type: 'file',
  name,
  filePath: file,
  summary,
  tags,
  complexity,
  ...(languageNotes ? { languageNotes } : {}),
});

// ---------- files ----------
const files = [
  F('Frontend/src/components/team-switcher.tsx', 'team-switcher.tsx',
    'Component chọn "team" (không gian làm việc) hiển thị ở đầu sidebar dưới dạng dropdown menu, lấy từ mẫu sidebar shadcn/ui.',
    ['component', 'navigation', 'sidebar', 'dropdown-menu'], 'moderate',
    'Dùng prop render của Base UI để tái sử dụng SidebarMenuButton làm trigger thay vì asChild như bản Radix.'),
  F('Frontend/src/components/ui/avatar.tsx', 'avatar.tsx',
    'Bộ component hiển thị ảnh đại diện gồm Avatar, ảnh, fallback, badge trạng thái và nhóm avatar xếp chồng.',
    ['component', 'ui-primitive', 'avatar', 'design-system'], 'moderate'),
  F('Frontend/src/components/ui/card.tsx', 'card.tsx',
    'Bộ component Card (khung nội dung) gồm header, title, description, action, content, footer dùng để bố cục các khối thông tin trong dashboard.',
    ['component', 'ui-primitive', 'card', 'layout', 'design-system'], 'moderate'),
  F('Frontend/src/components/ui/chart.tsx', 'chart.tsx',
    'Lớp bọc Recharts cung cấp ChartContainer (bơm CSS variable màu theo ChartConfig), tooltip và legend tùy biến cho toàn bộ biểu đồ trong ứng dụng.',
    ['component', 'chart', 'data-visualization', 'recharts', 'design-system'], 'complex',
    'Sinh thẻ style động từ ChartConfig để ánh xạ token màu light/dark thành biến --color-* cho từng series.'),
  F('Frontend/src/components/ui/collapsible.tsx', 'collapsible.tsx',
    'Wrapper mỏng quanh Base UI Collapsible, xuất Collapsible, CollapsibleTrigger và CollapsibleContent theo chuẩn shadcn/ui.',
    ['component', 'ui-primitive', 'collapsible', 'design-system'], 'simple'),
  F('Frontend/src/components/ui/dropdown-menu.tsx', 'dropdown-menu.tsx',
    'Bộ component dropdown menu đầy đủ (item, label, checkbox, radio, submenu, separator, shortcut) bọc Base UI Menu với style Tailwind thống nhất.',
    ['component', 'ui-primitive', 'dropdown-menu', 'design-system'], 'complex'),
  F('Frontend/src/components/ui/field.tsx', 'field.tsx',
    'Bộ primitive bố cục form (Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldSeparator) giúp hiển thị lỗi validate dưới từng ô nhập.',
    ['component', 'ui-primitive', 'form', 'validation', 'design-system'], 'complex'),
  F('Frontend/src/components/ui/separator.tsx', 'separator.tsx',
    'Component đường kẻ phân cách ngang/dọc, bọc Base UI Separator và tự chọn hướng mặc định.',
    ['component', 'ui-primitive', 'separator', 'design-system'], 'simple'),
  F('Frontend/src/components/ui/sheet.tsx', 'sheet.tsx',
    'Component panel trượt từ cạnh màn hình (drawer/sheet) gồm overlay, content 4 hướng, header, footer, title và description.',
    ['component', 'ui-primitive', 'sheet', 'overlay', 'design-system'], 'moderate'),
  F('Frontend/src/components/ui/sidebar.tsx', 'sidebar.tsx',
    'Bộ component sidebar hoàn chỉnh của shadcn/ui: provider lưu trạng thái mở/đóng bằng cookie, các biến thể hiển thị, menu/submenu, skeleton và tự chuyển sang Sheet trên mobile.',
    ['component', 'ui-primitive', 'sidebar', 'navigation', 'design-system'], 'complex',
    'Quản lý trạng thái collapse bằng cookie sidebar_state và phím tắt Ctrl/Cmd+B; dùng useRender của Base UI cho các nút có thể render thành link.'),
  F('Frontend/src/components/ui/tabs.tsx', 'tabs.tsx',
    'Bộ component tabs (Tabs, TabsList, TabsTrigger, TabsContent) bọc Base UI Tabs với biến thể default và line.',
    ['component', 'ui-primitive', 'tabs', 'design-system'], 'moderate'),
  F('Frontend/src/components/ui/tooltip.tsx', 'tooltip.tsx',
    'Component tooltip bọc Base UI Tooltip gồm provider cấu hình delay và content định vị theo side/align.',
    ['component', 'ui-primitive', 'tooltip', 'design-system'], 'moderate'),
  F('Frontend/src/hooks/use-mobile.ts', 'use-mobile.ts',
    'Hook theo dõi breakpoint 768px qua matchMedia để xác định thiết bị mobile, phục vụ layout responsive và sidebar.',
    ['hook', 'responsive', 'media-query'], 'simple'),
  F('Frontend/src/hooks/useWebSocket.ts', 'useWebSocket.ts',
    'Hook quản lý vòng đời kết nối WebSocket theo token đăng nhập: tự kết nối khi có token và ngắt kết nối khi đăng xuất hoặc hết phiên.',
    ['hook', 'websocket', 'auth', 'lifecycle'], 'simple'),
  F('Frontend/src/main.tsx', 'main.tsx',
    'Điểm khởi động ứng dụng React 19: mount component App vào #root trong StrictMode và nạp index.css.',
    ['entry-point', 'bootstrap', 'react'], 'simple'),
  F('Frontend/src/pages/User/DashboardPage.tsx', 'DashboardPage.tsx',
    'Trang dashboard người dùng: bọc SidebarProvider + AppSidebar, sau đó bố cục lời chào, thẻ thống kê, biểu đồ dòng tiền, cơ cấu chi tiêu, giao dịch gần đây và tiến độ ngân sách.',
    ['page', 'dashboard', 'layout', 'analytics'], 'simple',
    'Bố cục theo quy ước h-screen overflow-hidden, chỉ vùng main được phép cuộn.'),
  F('Frontend/src/pages/User/ProfilePage.tsx', 'ProfilePage.tsx',
    'Trang hồ sơ cá nhân: bố cục hai cột gồm thẻ avatar và form thông tin/đổi mật khẩu, tự cuộn tới #account-settings và ẩn đổi mật khẩu với tài khoản Google.',
    ['page', 'profile', 'form', 'account'], 'moderate'),
  F('Frontend/src/pages/User/SavingsPage.tsx', 'SavingsPage.tsx',
    'Trang "Tiết kiệm & Sổ nợ" dùng Tabs để chuyển giữa mục tiêu tiết kiệm (SavingGoals) và sổ nợ (DebtLedger).',
    ['page', 'savings', 'debt', 'tabs'], 'simple'),
  F('Frontend/src/pages/User/SigninPage.tsx', 'SigninPage.tsx',
    'Trang đăng nhập, đặt SigninForm bên trong khung bố cục AuthShell.',
    ['page', 'auth', 'signin'], 'simple'),
  F('Frontend/src/pages/User/SignupPage.tsx', 'SignupPage.tsx',
    'Trang đăng ký, đặt SignupForm bên trong khung bố cục AuthShell.',
    ['page', 'auth', 'signup'], 'simple'),
  F('Frontend/src/pages/auth/OAuth2CallbackPage.tsx', 'OAuth2CallbackPage.tsx',
    'Trang xử lý callback OAuth2 Google: đọc code/error từ query, gọi loginWithGoogle đúng một lần rồi điều hướng về dashboard hoặc trang đăng nhập, hiển thị spinner trong lúc chờ.',
    ['page', 'auth', 'oauth2', 'callback'], 'simple',
    'Dùng useRef làm cờ chống gọi hai lần để an toàn với StrictMode của React 19.'),
  F('Frontend/src/stores/useAnalyticsStore.ts', 'useAnalyticsStore.ts',
    'Zustand store tải dữ liệu thống kê dashboard: tóm tắt tài chính theo tháng/năm, dòng tiền theo năm và cơ cấu chi tiêu, kèm cờ loading riêng cho từng phần.',
    ['store', 'zustand', 'analytics', 'state-management'], 'simple'),
  F('Frontend/src/stores/useAuthStore.ts', 'useAuthStore.ts',
    'Zustand store quản lý xác thực: token, người dùng, đăng ký/đăng nhập/đăng xuất, refresh token, đăng nhập Google, xác thực OTP, cập nhật hồ sơ và upload avatar.',
    ['store', 'zustand', 'auth', 'state-management'], 'moderate',
    'Gọi authService và hiển thị phản hồi bằng toast sonner, đồng thời ném lại lỗi để form phía gọi xử lý.'),
];

// ---------- function nodes ----------
const fns = [
  // team-switcher
  FN('Frontend/src/components/team-switcher.tsx', 'TeamSwitcher', [23, 98],
    'Dropdown chọn team đang hoạt động: giữ activeTeam trong state cục bộ, render danh sách team kèm logo, gói dịch vụ và phím tắt, mở sang phải trên desktop và xuống dưới trên mobile.',
    ['component', 'dropdown', 'state', 'navigation'], 'moderate'),

  // avatar
  FN('Frontend/src/components/ui/avatar.tsx', 'Avatar', [5, 23],
    'Khung avatar gốc, nhận prop size để chọn kích thước và chuyển tiếp props xuống Base UI Avatar Root.',
    ['component', 'avatar', 'ui-primitive'], 'simple'),
  FN('Frontend/src/components/ui/avatar.tsx', 'AvatarImage', [25, 36],
    'Ảnh đại diện bên trong Avatar, tự co giãn và ẩn khi tải lỗi để lộ phần fallback.',
    ['component', 'avatar', 'image'], 'simple'),
  FN('Frontend/src/components/ui/avatar.tsx', 'AvatarFallback', [38, 52],
    'Nội dung dự phòng (chữ viết tắt hoặc icon) hiển thị khi ảnh đại diện chưa tải hoặc tải thất bại.',
    ['component', 'avatar', 'fallback'], 'simple'),
  FN('Frontend/src/components/ui/avatar.tsx', 'AvatarBadge', [54, 68],
    'Chấm badge trạng thái gắn ở góc dưới bên phải của avatar.',
    ['component', 'avatar', 'badge'], 'simple'),
  FN('Frontend/src/components/ui/avatar.tsx', 'AvatarGroup', [70, 81],
    'Bọc một hàng nhiều avatar xếp chồng với khoảng cách âm để hiển thị nhóm người dùng.',
    ['component', 'avatar', 'group'], 'simple'),
  FN('Frontend/src/components/ui/avatar.tsx', 'AvatarGroupCount', [83, 97],
    'Ô hiển thị số lượng thành viên còn lại trong một AvatarGroup.',
    ['component', 'avatar', 'group'], 'simple'),

  // card
  FN('Frontend/src/components/ui/card.tsx', 'Card', [4, 20],
    'Khung chứa nội dung dạng thẻ với border, bo góc và biến thể kích thước default/sm.',
    ['component', 'card', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardHeader', [22, 33],
    'Phần đầu thẻ, dùng grid để bố trí title, description và action.',
    ['component', 'card', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardTitle', [35, 46],
    'Tiêu đề của thẻ với kiểu chữ đậm vừa.',
    ['component', 'card', 'typography'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardDescription', [48, 56],
    'Mô tả phụ dưới tiêu đề thẻ, dùng màu chữ muted.',
    ['component', 'card', 'typography'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardAction', [58, 69],
    'Vùng đặt hành động (nút, menu) ở góc phải phần đầu thẻ.',
    ['component', 'card', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardContent', [71, 79],
    'Vùng nội dung chính của thẻ với padding chuẩn.',
    ['component', 'card', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/card.tsx', 'CardFooter', [81, 92],
    'Chân thẻ chứa các hành động hoặc thông tin bổ sung.',
    ['component', 'card', 'layout'], 'simple'),

  // chart
  FN('Frontend/src/components/ui/chart.tsx', 'ChartContainer', [39, 79],
    'Bọc Recharts ResponsiveContainer, tạo ChartContext, sinh id duy nhất và render ChartStyle để áp biến màu cho từng series.',
    ['component', 'chart', 'context', 'recharts'], 'moderate'),
  FN('Frontend/src/components/ui/chart.tsx', 'ChartStyle', [81, 112],
    'Sinh thẻ style động từ ChartConfig, ánh xạ màu light/dark thành biến --color-* mà biểu đồ sử dụng.',
    ['component', 'chart', 'theming', 'css-variables'], 'moderate'),
  FN('Frontend/src/components/ui/chart.tsx', 'ChartTooltipContent', [116, 268],
    'Nội dung tooltip tùy biến: hiển thị nhãn, chỉ báo màu và giá trị từng series, hỗ trợ formatter, labelFormatter, ẩn nhãn/chỉ báo và nhiều kiểu indicator.',
    ['component', 'chart', 'tooltip', 'recharts'], 'complex'),
  FN('Frontend/src/components/ui/chart.tsx', 'ChartLegendContent', [272, 325],
    'Nội dung legend tùy biến, lọc các item có value và hiển thị icon/màu kèm nhãn theo ChartConfig.',
    ['component', 'chart', 'legend', 'recharts'], 'moderate'),
  FN('Frontend/src/components/ui/chart.tsx', 'getPayloadConfigFromPayload', [327, 361],
    'Helper trích xuất cấu hình (label, màu) của một series từ payload Recharts dựa trên key hoặc dataKey.',
    ['utility', 'chart', 'helper'], 'moderate', false),

  // dropdown-menu
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuContent', [20, 49],
    'Vùng nội dung menu bung ra với cấu hình align/side/offset, hiệu ứng mở và style popup thống nhất.',
    ['component', 'dropdown-menu', 'popup'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuLabel', [55, 73],
    'Nhãn nhóm không tương tác trong menu, hỗ trợ biến thể inset.',
    ['component', 'dropdown-menu', 'label'], 'simple'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuItem', [75, 96],
    'Mục menu có thể bấm, hỗ trợ biến thể destructive và inset cùng trạng thái disabled.',
    ['component', 'dropdown-menu', 'menu-item'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuSubTrigger', [102, 124],
    'Mục mở submenu con, kèm icon mũi tên chỉ hướng và biến thể inset.',
    ['component', 'dropdown-menu', 'submenu'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuSubContent', [126, 145],
    'Vùng nội dung của submenu, mặc định mở sang phải và lệch lên trên một chút.',
    ['component', 'dropdown-menu', 'submenu'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuCheckboxItem', [147, 179],
    'Mục menu dạng checkbox, hiển thị dấu tích ở bên trái khi được chọn.',
    ['component', 'dropdown-menu', 'checkbox'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuRadioItem', [190, 220],
    'Mục menu dạng radio, hiển thị chấm tròn khi được chọn.',
    ['component', 'dropdown-menu', 'radio'], 'moderate'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuSeparator', [222, 233],
    'Đường phân cách giữa các nhóm mục menu.',
    ['component', 'dropdown-menu', 'separator'], 'simple'),
  FN('Frontend/src/components/ui/dropdown-menu.tsx', 'DropdownMenuShortcut', [235, 249],
    'Hiển thị tổ hợp phím tắt canh phải trong một mục menu.',
    ['component', 'dropdown-menu', 'shortcut'], 'simple'),

  // field
  FN('Frontend/src/components/ui/field.tsx', 'FieldSet', [8, 19],
    'Nhóm fieldset gốc cho cụm trường nhập, style khoảng cách dọc thống nhất.',
    ['component', 'form', 'fieldset'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldLegend', [21, 37],
    'Chú thích (legend) cho FieldSet với biến thể legend/label.',
    ['component', 'form', 'legend'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldGroup', [39, 50],
    'Container xếp các field theo cột với khoảng cách cố định.',
    ['component', 'form', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'Field', [70, 84],
    'Bọc một trường nhập, hỗ trợ hướng vertical/horizontal/responsive và trạng thái invalid.',
    ['component', 'form', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldContent', [86, 97],
    'Vùng nội dung co giãn bên trong field, xếp label và control theo cột.',
    ['component', 'form', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldLabel', [99, 114],
    'Nhãn của trường nhập, kèm style cho trạng thái disabled và lỗi.',
    ['component', 'form', 'label'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldTitle', [116, 127],
    'Tiêu đề phụ trong field dùng khi nhãn không cần gắn trực tiếp với input.',
    ['component', 'form', 'typography'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldDescription', [129, 142],
    'Dòng mô tả hoặc hướng dẫn hiển thị dưới nhãn trường nhập.',
    ['component', 'form', 'description'], 'simple'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldSeparator', [144, 172],
    'Đường phân cách giữa các field, có thể kèm nhãn chữ nằm giữa đường kẻ.',
    ['component', 'form', 'separator'], 'moderate'),
  FN('Frontend/src/components/ui/field.tsx', 'FieldError', [174, 223],
    'Hiển thị lỗi validate của trường: nhận mảng errors hoặc children, khử trùng lặp thông điệp và render bằng màu text-destructive.',
    ['component', 'form', 'validation', 'error-display'], 'moderate'),

  // separator
  FN('Frontend/src/components/ui/separator.tsx', 'Separator', [4, 20],
    'Đường phân cách ngang hoặc dọc dựa trên Base UI Separator, mặc định theo hướng ngang.',
    ['component', 'separator', 'ui-primitive'], 'simple'),

  // sheet
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetOverlay', [26, 37],
    'Lớp phủ mờ phía sau sheet khi mở, kèm hiệu ứng fade.',
    ['component', 'sheet', 'overlay'], 'simple'),
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetContent', [39, 81],
    'Panel trượt chính của sheet: hỗ trợ 4 hướng top/right/bottom/left, nút đóng mặc định và chuyển tiếp props vào Base UI Dialog Popup.',
    ['component', 'sheet', 'dialog'], 'moderate'),
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetHeader', [83, 91],
    'Phần đầu sheet chứa tiêu đề và mô tả.',
    ['component', 'sheet', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetFooter', [93, 101],
    'Chân sheet chứa các nút hành động.',
    ['component', 'sheet', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetTitle', [103, 114],
    'Tiêu đề của sheet, gắn data-slot để đảm bảo accessibility của dialog.',
    ['component', 'sheet', 'typography'], 'simple'),
  FN('Frontend/src/components/ui/sheet.tsx', 'SheetDescription', [116, 127],
    'Mô tả phụ của sheet, dùng màu chữ muted.',
    ['component', 'sheet', 'typography'], 'simple'),

  // sidebar
  FN('Frontend/src/components/ui/sidebar.tsx', 'useSidebar', [45, 52],
    'Hook truy cập SidebarContext và ném lỗi rõ ràng nếu được dùng ngoài SidebarProvider.',
    ['hook', 'context', 'sidebar'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarProvider', [54, 148],
    'Provider quản lý trạng thái mở/đóng của sidebar cho desktop và mobile, đồng bộ cookie sidebar_state và đăng ký phím tắt Ctrl/Cmd+B.',
    ['component', 'provider', 'sidebar', 'state'], 'complex'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'Sidebar', [150, 250],
    'Component sidebar gốc: hỗ trợ biến thể sidebar/floating/inset, chế độ thu gọn offcanvas/icon/none và tự render bằng Sheet trên thiết bị mobile.',
    ['component', 'sidebar', 'layout', 'responsive'], 'complex'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarTrigger', [252, 276],
    'Nút bấm mở/đóng sidebar, kèm tooltip hiển thị phím tắt.',
    ['component', 'sidebar', 'button'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarRail', [278, 301],
    'Dải mỏng ở mép sidebar cho phép bấm hoặc kéo để thu gọn/mở rộng.',
    ['component', 'sidebar', 'interaction'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarInset', [303, 314],
    'Vùng nội dung chính nằm cạnh sidebar, style thay đổi theo biến thể inset.',
    ['component', 'sidebar', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarInput', [316, 328],
    'Ô nhập liệu dùng trong sidebar (ví dụ ô tìm kiếm) với style đồng bộ.',
    ['component', 'sidebar', 'input'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarHeader', [330, 339],
    'Phần đầu sidebar, thường chứa logo hoặc team switcher.',
    ['component', 'sidebar', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarFooter', [341, 350],
    'Phần chân sidebar, thường chứa menu người dùng.',
    ['component', 'sidebar', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarSeparator', [352, 364],
    'Đường phân cách bên trong sidebar, tự co theo chiều rộng.',
    ['component', 'sidebar', 'separator'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarContent', [366, 378],
    'Vùng cuộn chứa nội dung chính của sidebar.',
    ['component', 'sidebar', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarGroup', [380, 389],
    'Nhóm các mục menu trong sidebar.',
    ['component', 'sidebar', 'group'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarGroupLabel', [391, 413],
    'Nhãn của nhóm menu, tự ẩn khi sidebar thu gọn dạng icon; hỗ trợ prop render để đổi thẻ.',
    ['component', 'sidebar', 'label'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarGroupAction', [415, 437],
    'Nút hành động gắn với một nhóm menu (ví dụ thêm mới).',
    ['component', 'sidebar', 'button'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarGroupContent', [439, 451],
    'Vùng nội dung của nhóm menu trong sidebar.',
    ['component', 'sidebar', 'layout'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenu', [453, 462],
    'Danh sách (ul) các mục menu trong sidebar.',
    ['component', 'sidebar', 'menu'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuItem', [464, 473],
    'Một mục (li) trong SidebarMenu.',
    ['component', 'sidebar', 'menu'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuButton', [497, 549],
    'Nút menu chính với các biến thể kích thước, trạng thái active, tooltip khi thu gọn và prop render để dùng làm link điều hướng.',
    ['component', 'sidebar', 'button', 'navigation'], 'complex'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuAction', [551, 579],
    'Nút hành động nhỏ gắn với mục menu, có thể chỉ hiện khi hover.',
    ['component', 'sidebar', 'button'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuBadge', [581, 596],
    'Badge số hoặc thông báo gắn ở cuối mục menu.',
    ['component', 'sidebar', 'badge'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuSkeleton', [598, 634],
    'Skeleton loading cho mục menu, tùy chọn hiển thị icon giả và độ rộng ngẫu nhiên.',
    ['component', 'sidebar', 'skeleton', 'loading'], 'moderate'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuSub', [636, 648],
    'Danh sách menu con (submenu) trong sidebar, có đường kẻ dọc dẫn hướng.',
    ['component', 'sidebar', 'submenu'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuSubItem', [650, 662],
    'Một mục trong submenu của sidebar.',
    ['component', 'sidebar', 'submenu'], 'simple'),
  FN('Frontend/src/components/ui/sidebar.tsx', 'SidebarMenuSubButton', [664, 694],
    'Nút của mục submenu với trạng thái active và hai kích thước sm/md.',
    ['component', 'sidebar', 'button'], 'moderate'),

  // tabs
  FN('Frontend/src/components/ui/tabs.tsx', 'Tabs', [5, 21],
    'Component gốc của tabs, đặt hướng hiển thị và cung cấp context cho danh sách tab và nội dung.',
    ['component', 'tabs', 'ui-primitive'], 'moderate'),
  FN('Frontend/src/components/ui/tabs.tsx', 'TabsList', [38, 51],
    'Thanh chứa các tab trigger, hỗ trợ biến thể default và line qua cva.',
    ['component', 'tabs', 'variants'], 'moderate'),
  FN('Frontend/src/components/ui/tabs.tsx', 'TabsTrigger', [53, 67],
    'Nút chọn tab với style active và các class data-active dùng cho tùy biến.',
    ['component', 'tabs', 'button'], 'moderate'),
  FN('Frontend/src/components/ui/tabs.tsx', 'TabsContent', [69, 77],
    'Vùng nội dung tương ứng với một tab, chỉ hiển thị khi tab được chọn.',
    ['component', 'tabs', 'panel'], 'simple'),

  // tooltip
  FN('Frontend/src/components/ui/tooltip.tsx', 'TooltipProvider', [6, 17],
    'Provider cấu hình delay mở tooltip cho toàn bộ cây con.',
    ['component', 'tooltip', 'provider'], 'simple'),
  FN('Frontend/src/components/ui/tooltip.tsx', 'TooltipContent', [27, 63],
    'Nội dung tooltip định vị theo side/align/offset, có animation mở và mũi tên chỉ vào trigger.',
    ['component', 'tooltip', 'popup'], 'moderate'),

  // hooks
  FN('Frontend/src/hooks/use-mobile.ts', 'useIsMobile', [5, 19],
    'Theo dõi media query max-width 767px và trả về boolean cho biết viewport hiện tại có phải mobile.',
    ['hook', 'responsive', 'media-query'], 'simple'),
  FN('Frontend/src/hooks/useWebSocket.ts', 'useWebSocket', [10, 27],
    'Effect theo dõi token trong useAuthStore: gọi webSocketService.connect(token) khi có token và disconnect() khi không, giữ vòng đời kết nối khớp trạng thái đăng nhập.',
    ['hook', 'websocket', 'auth', 'effect'], 'simple'),

  // pages
  FN('Frontend/src/pages/User/DashboardPage.tsx', 'HomePage', [19, 42],
    'Component trang dashboard: dựng SidebarProvider + AppSidebar và lưới 12 cột chứa DashboardGreeting, StatCards, CashFlowChart, ExpenseStructureChart, RecentTransactions và BudgetProgress.',
    ['component', 'page', 'dashboard', 'layout'], 'simple'),
  FN('Frontend/src/pages/User/ProfilePage.tsx', 'ProfilePage', [17, 59],
    'Component trang hồ sơ: đọc user từ store, cuộn tới #account-settings khi hash khớp, render ProfileAvatarCard, ProfileInfoForm và ChangePasswordForm (ẩn với tài khoản Google).',
    ['component', 'page', 'profile', 'form'], 'moderate'),
  FN('Frontend/src/pages/User/SavingsPage.tsx', 'SavingsPage', [9, 36],
    'Component trang Tiết kiệm và Sổ nợ, dùng Tabs để chuyển giữa SavingGoals và DebtLedger.',
    ['component', 'page', 'savings', 'tabs'], 'simple'),
  FN('Frontend/src/pages/User/SigninPage.tsx', 'SigninPage', [4, 10],
    'Component trang đăng nhập, bọc SigninForm trong AuthShell.',
    ['component', 'page', 'auth'], 'simple'),
  FN('Frontend/src/pages/User/SignupPage.tsx', 'SignupPage', [4, 10],
    'Component trang đăng ký, bọc SignupForm trong AuthShell.',
    ['component', 'page', 'auth'], 'simple'),
  FN('Frontend/src/pages/auth/OAuth2CallbackPage.tsx', 'OAuth2CallbackPage', [7, 49],
    'Component xử lý callback OAuth2: dùng ref chống gọi hai lần, đọc code/error, gọi loginWithGoogle rồi điều hướng về / hoặc /signin, hiển thị spinner trong lúc xác thực.',
    ['component', 'page', 'oauth2', 'auth'], 'moderate'),
];

// ---------- imports ----------
const batches = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/batches.json', 'utf8'));
const b = batches.batches.find((x) => x.batchIndex === 9);
const importData = b.batchImportData;

const imports = [];
for (const file of b.files.map((f) => f.path)) {
  for (const target of importData[file] || []) {
    imports.push({ source: `file:${file}`, target: `file:${target}`, type: 'imports', direction: 'forward', weight: 0.7 });
  }
}

// ---------- extra semantic edges ----------
const calls = [
  {
    source: 'function:Frontend/src/components/team-switcher.tsx:TeamSwitcher',
    target: 'function:Frontend/src/components/ui/sidebar.tsx:useSidebar',
    type: 'calls', direction: 'forward', weight: 0.8,
  },
  {
    source: 'function:Frontend/src/components/ui/sidebar.tsx:SidebarProvider',
    target: 'function:Frontend/src/hooks/use-mobile.ts:useIsMobile',
    type: 'calls', direction: 'forward', weight: 0.8,
  },
];

// ---------- assemble ----------
const nodes = [...files, ...fns.map(({ _exported, ...n }) => n)];
const edges = [];

for (const f of fns) {
  edges.push({ source: `file:${f.filePath}`, target: f.id, type: 'contains', direction: 'forward', weight: 1.0 });
  if (f._exported) {
    edges.push({ source: `file:${f.filePath}`, target: f.id, type: 'exports', direction: 'forward', weight: 0.8 });
  }
}
edges.push(...imports, ...calls);

// ---------- partition into 3 parts ----------
const sortedFiles = b.files.map((f) => f.path).slice().sort();
const parts = 3;
const size = Math.ceil(sortedFiles.length / parts);
const groups = [];
for (let i = 0; i < parts; i++) groups.push(new Set(sortedFiles.slice(i * size, (i + 1) * size)));

const outDir = 'F:/DOANTOTNGHIEP/.ua/intermediate';
const report = [];
groups.forEach((group, idx) => {
  const pn = nodes.filter((n) => group.has(n.filePath));
  const pnIds = new Set(pn.map((n) => n.id));
  const pe = edges.filter((e) => pnIds.has(e.source));
  const file = `${outDir}/batch-9-part-${idx + 1}.json`;
  fs.writeFileSync(file, JSON.stringify({ nodes: pn, edges: pe }, null, 2));
  report.push({ file, files: [...group], nodes: pn.length, edges: pe.length });
});

console.log(JSON.stringify(report.map((r) => ({ file: r.file, files: r.files.length, nodes: r.nodes, edges: r.edges })), null, 1));
console.log('total nodes', nodes.length, 'total edges', edges.length, 'import edges', imports.length);
const expected = Object.values(importData).reduce((a, v) => a + v.length, 0);
console.log('expected import edges', expected);
