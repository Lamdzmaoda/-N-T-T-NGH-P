import fs from 'node:fs';

const B = 'Backend/src/main/java/org/example/backend/';
const batches = JSON.parse(fs.readFileSync('.ua/intermediate/batches.json', 'utf8'));
const batch = batches.batches.find((x) => x.batchIndex === 1);
const importData = batch.batchImportData;

const fileNodes = {
  'client/GoogleIdentityClient.java': {
    summary:
      'Client tích hợp Google OAuth2: đổi authorization code lấy access token tại oauth2.googleapis.com rồi gọi endpoint userinfo để lấy hồ sơ người dùng, ném AppException(UNAUTHENTICATED) khi thất bại.',
    tags: ['oauth2', 'http-client', 'external-integration', 'authentication'],
    complexity: 'moderate',
    languageNotes: 'Dùng RestClient của Spring 6 với MultiValueMap cho form-urlencoded và @Value để nạp client-id/secret từ cấu hình.',
  },
  'config/WebSocketAuthInterceptor.java': {
    summary:
      'ChannelInterceptor cho WebSocket STOMP: đọc Bearer token trong frame CONNECT, xác thực qua AuthenticationService và gắn Principal userId cho phiên kết nối để định tuyến thông báo cá nhân.',
    tags: ['websocket', 'middleware', 'authentication', 'stomp'],
    complexity: 'moderate',
  },
  'configuration/ApplicationInitConfig.java': {
    summary:
      'Cấu hình khởi tạo dữ liệu khi ứng dụng boot: tạo role USER/ADMIN, tài khoản admin mặc định và seed 12 danh mục mặc định nếu chưa tồn tại.',
    tags: ['configuration', 'bootstrap', 'data-seeding', 'spring-bean'],
    complexity: 'moderate',
    languageNotes: 'ApplicationRunner bean idempotent: kiểm tra tồn tại trước khi ghi, đồng thời mã hóa lại mật khẩu admin bằng BCrypt mỗi lần khởi động.',
  },
  'configuration/CustomJwtDecoder.java': {
    summary:
      'Bean giải mã JWT tùy chỉnh: gọi AuthenticationService.introspect để loại token không hợp lệ/đã thu hồi trước khi giải mã bằng NimbusJwtDecoder với thuật toán HS512 và signerKey.',
    tags: ['jwt', 'security', 'configuration', 'authentication'],
    complexity: 'moderate',
    languageNotes: 'NimbusJwtDecoder được lazy-init và cache trong field để tránh khởi tạo lại mỗi lần giải mã.',
  },
  'constrant/CategoryDefault.java': {
    summary:
      'Khai báo danh sách hằng Category mặc định (8 khoản chi, 4 khoản thu) kèm icon và mã màu, dùng làm dữ liệu seed cho danh mục hệ thống.',
    tags: ['constants', 'data-seeding', 'category', 'initialization'],
    complexity: 'simple',
  },
  'constrant/PredefinedRole.java': {
    summary: 'Hằng số tên role hệ thống (USER, ADMIN) dùng thống nhất cho phân quyền và bước khởi tạo dữ liệu.',
    tags: ['constants', 'rbac', 'authorization'],
    complexity: 'simple',
  },
  'controller/ai/AiController.java': {
    summary:
      'REST controller /ai cho trợ lý tài chính PFT AI: chat đồng bộ, chat streaming qua SSE, xem/xóa lịch sử hội thoại, quét hóa đơn bằng vision và kiểm tra quota trong ngày.',
    tags: ['api-handler', 'ai', 'sse', 'multipart', 'rest-controller'],
    complexity: 'moderate',
    languageNotes: 'Endpoint streaming trả SseEmitter với produces TEXT_EVENT_STREAM; endpoint quét hóa đơn nhận multipart/form-data.',
  },
  'controller/auth/AuthenticationController.java': {
    summary:
      'API xác thực /auth: đăng nhập cấp access token kèm refresh token trong cookie HttpOnly 7 ngày, introspect, logout, refresh rotation, đăng nhập Google outbound và xác thực/gửi lại OTP email.',
    tags: ['api-handler', 'authentication', 'jwt', 'cookie', 'oauth2'],
    complexity: 'complex',
    languageNotes: 'Refresh token được ưu tiên đọc từ @CookieValue (web) và fallback sang request body (mobile/Postman).',
  },
  'controller/auth/UserController.java': {
    summary:
      'API quản lý người dùng /users: tạo/cập nhật hồ sơ, đổi mật khẩu, lấy myInfo, xóa, bật-tắt trạng thái, upload avatar và danh sách phân trang có filter cho admin.',
    tags: ['api-handler', 'user-management', 'pagination', 'rest-controller'],
    complexity: 'moderate',
  },
  'controller/budget/BudgetController.java': {
    summary:
      'API ngân sách /budgets theo danh mục: tạo ngân sách, xem tiến độ chi tiêu theo tháng/năm, cập nhật, xóa mềm, khôi phục và xóa vĩnh viễn khỏi thùng rác.',
    tags: ['api-handler', 'budget', 'soft-delete', 'rest-controller'],
    complexity: 'moderate',
  },
  'controller/categories/CategoryController.java': {
    summary:
      'API danh mục /categories: CRUD danh mục cá nhân (xóa mềm và khôi phục) cùng nhóm endpoint /admin quản lý danh mục hệ thống (tạo, sửa, ẩn/hiện, xóa vĩnh viễn).',
    tags: ['api-handler', 'category', 'admin', 'soft-delete', 'rest-controller'],
    complexity: 'moderate',
  },
  'controller/notification/NotificationController.java': {
    summary:
      'API thông báo /notifications: lấy danh sách kèm số lượng chưa đọc, đánh dấu đã đọc một thông báo hoặc toàn bộ thông báo.',
    tags: ['api-handler', 'notification', 'rest-controller'],
    complexity: 'simple',
  },
  'controller/upload/UploadController.java': {
    summary:
      'API upload /upload/invoice: nhận file ảnh hóa đơn, lấy người dùng hiện tại và đẩy lên Cloudinary theo thư mục người dùng, trả về URL an toàn.',
    tags: ['api-handler', 'upload', 'cloudinary', 'multipart'],
    complexity: 'simple',
  },
  'dto/request/ai/AiChatRequest.java': {
    summary: 'DTO request cho chat AI, ràng buộc nội dung không được rỗng và tối đa 2000 ký tự.',
    tags: ['data-model', 'dto', 'validation', 'ai'],
    complexity: 'simple',
  },
  'dto/request/auth/AuthenticationRequest.java': {
    summary: 'DTO chứa username và password cho luồng đăng nhập.',
    tags: ['data-model', 'dto', 'authentication'],
    complexity: 'simple',
  },
  'dto/request/auth/ChangePasswordRequest.java': {
    summary:
      'DTO đổi mật khẩu gồm mật khẩu cũ, mật khẩu mới (tối thiểu 8 ký tự) và trường xác nhận mật khẩu tùy chọn.',
    tags: ['data-model', 'dto', 'validation', 'authentication'],
    complexity: 'simple',
  },
  'dto/request/auth/IntrospectRequest.java': {
    summary: 'DTO chứa token cần kiểm tra tính hợp lệ.',
    tags: ['data-model', 'dto', 'jwt'],
    complexity: 'simple',
  },
  'dto/request/auth/LogoutRequest.java': {
    summary: 'DTO chứa refresh token cần thu hồi khi người dùng đăng xuất.',
    tags: ['data-model', 'dto', 'authentication'],
    complexity: 'simple',
  },
  'dto/request/auth/RefreshRequest.java': {
    summary: 'DTO chứa refresh token dùng để xoay vòng và cấp lại access token.',
    tags: ['data-model', 'dto', 'jwt'],
    complexity: 'simple',
  },
  'dto/request/auth/UserRequest.java': {
    summary:
      'DTO tạo người dùng gồm username, email, password, số điện thoại và ngày sinh, có ràng buộc độ dài và tuổi tối thiểu 18.',
    tags: ['data-model', 'dto', 'validation', 'user-management'],
    complexity: 'simple',
  },
  'dto/request/auth/UserUpdateRequest.java': {
    summary: 'DTO cập nhật hồ sơ cá nhân: số điện thoại, ngày sinh, họ tên và bio.',
    tags: ['data-model', 'dto', 'validation', 'user-management'],
    complexity: 'simple',
  },
  'dto/request/budget/BudgetRequest.java': {
    summary:
      'DTO thiết lập ngân sách gồm danh mục, hạn mức (tối thiểu 1.000đ), tháng và năm áp dụng với ràng buộc khoảng giá trị.',
    tags: ['data-model', 'dto', 'validation', 'budget'],
    complexity: 'simple',
  },
  'dto/request/categories/CategoryRequest.java': {
    summary: 'Record DTO dùng chung cho tạo và cập nhật danh mục, gồm name, type, icon và color.',
    tags: ['data-model', 'dto', 'category', 'java-record'],
    complexity: 'simple',
    languageNotes: 'Dùng Java record kèm override name() để giữ nguyên hợp đồng getter với phần còn lại của code.',
  },
  'dto/response/ai/AiChatResponse.java': {
    summary:
      'DTO phản hồi chat AI gồm nội dung trả lời, bản nháp giao dịch (draft) tùy chọn và thời điểm phản hồi; bỏ qua trường null khi serialize.',
    tags: ['data-model', 'dto', 'ai', 'serialization'],
    complexity: 'simple',
  },
  'dto/response/ai/AiMessageItem.java': {
    summary: 'DTO một lượt tin nhắn trong lịch sử hội thoại AI, gồm role (user/assistant) và content.',
    tags: ['data-model', 'dto', 'ai'],
    complexity: 'simple',
  },
  'dto/response/ai/AiQuotaResponse.java': {
    summary:
      'DTO thống kê quota AI trong ngày: ngày sử dụng cùng giới hạn, đã dùng và còn lại cho hai nghiệp vụ chat và quét hóa đơn.',
    tags: ['data-model', 'dto', 'ai', 'rate-limit'],
    complexity: 'simple',
  },
  'dto/response/ai/ReceiptScanResponse.java': {
    summary:
      'DTO kết quả quét hóa đơn: số tiền, tên cửa hàng, ghi chú, danh mục gợi ý (id và tên) và ngày giao dịch để điền sẵn form.',
    tags: ['data-model', 'dto', 'ai', 'ocr'],
    complexity: 'simple',
  },
  'dto/response/auth/AuthenticationResponse.java': {
    summary: 'DTO trả về access token, refresh token và cờ authenticated sau khi xác thực thành công.',
    tags: ['data-model', 'dto', 'authentication', 'jwt'],
    complexity: 'simple',
  },
  'dto/response/auth/IntrospectResponse.java': {
    summary: 'DTO kết quả kiểm tra token với cờ valid.',
    tags: ['data-model', 'dto', 'jwt'],
    complexity: 'simple',
  },
  'dto/response/auth/UserResponse.java': {
    summary:
      'DTO hồ sơ người dùng trả về client gồm thông tin cá nhân, tập vai trò, avatar, bio, trạng thái hoạt động và provider đăng nhập; bỏ qua trường null.',
    tags: ['data-model', 'dto', 'user-management', 'serialization'],
    complexity: 'simple',
  },
  'dto/response/auth/outbound/GoogleTokenResponse/GoogleTokenResponse.java': {
    summary:
      'DTO ánh xạ phản hồi token của Google OAuth2 (access_token, expires_in, scope, token_type, id_token) qua @JsonProperty snake_case.',
    tags: ['data-model', 'dto', 'oauth2', 'serialization'],
    complexity: 'simple',
  },
  'dto/response/auth/outbound/GoogleTokenResponse/GoogleUserInfoResponse.java': {
    summary:
      'DTO ánh xạ hồ sơ người dùng từ Google userinfo (sub, email, email_verified, name, given_name, family_name, picture).',
    tags: ['data-model', 'dto', 'oauth2', 'serialization'],
    complexity: 'simple',
  },
  'dto/response/budget/BudgetProgressResponse.java': {
    summary:
      'DTO tiến độ ngân sách theo danh mục: số đã chi, hạn mức, phần trăm, màu/icon danh mục, màu thanh tiến trình và cờ vượt hạn mức.',
    tags: ['data-model', 'dto', 'budget', 'reporting'],
    complexity: 'simple',
  },
  'dto/response/categories/CategoryResponse.java': {
    summary: 'Record DTO trả về thông tin danh mục kèm cờ isDefault và isActive.',
    tags: ['data-model', 'dto', 'category', 'java-record'],
    complexity: 'simple',
  },
  'dto/response/notification/NotificationListResponse.java': {
    summary: 'DTO danh sách thông báo kèm số lượng thông báo chưa đọc.',
    tags: ['data-model', 'dto', 'notification'],
    complexity: 'simple',
  },
};

const classNodes = [
  ['client/GoogleIdentityClient.java', 'GoogleIdentityClient', [20, 71],
    'Bean client gọi Google OAuth2 token endpoint rồi userinfo để đổi authorization code thành hồ sơ người dùng.',
    ['oauth2', 'http-client', 'external-integration'], 'moderate'],
  ['config/WebSocketAuthInterceptor.java', 'WebSocketAuthInterceptor', [23, 66],
    'Interceptor STOMP xác thực JWT ngay ở frame CONNECT và gán Principal userId cho phiên WebSocket.',
    ['websocket', 'middleware', 'authentication'], 'moderate'],
  ['configuration/ApplicationInitConfig.java', 'ApplicationInitConfig', [23, 91],
    'Lớp @Configuration định nghĩa ApplicationRunner seed role, tài khoản admin và danh mục mặc định khi khởi động.',
    ['configuration', 'bootstrap', 'data-seeding'], 'moderate'],
  ['configuration/CustomJwtDecoder.java', 'CustomJwtDecoder', [23, 55],
    'Triển khai JwtDecoder: gọi introspect để kiểm tra token còn hiệu lực rồi giải mã HS512 bằng NimbusJwtDecoder.',
    ['jwt', 'security', 'configuration'], 'moderate'],
  ['constrant/CategoryDefault.java', 'CategoryDefault', [8, 40],
    'Lớp hằng giữ danh sách Category mặc định (icon, màu, type) phục vụ seed dữ liệu danh mục hệ thống.',
    ['constants', 'data-seeding', 'category'], 'simple'],
  ['controller/ai/AiController.java', 'AiController', [24, 80],
    'Controller /ai cung cấp chat, chat streaming SSE, lịch sử hội thoại, quét hóa đơn và quota cho trợ lý PFT AI.',
    ['api-handler', 'ai', 'sse'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'AuthenticationController', [24, 157],
    'Controller /auth xử lý cấp token, introspect, logout, refresh rotation, Google login và OTP email, quản lý cookie refreshToken.',
    ['api-handler', 'authentication', 'cookie'], 'complex'],
  ['controller/auth/UserController.java', 'UserController', [29, 112],
    'Controller /users quản lý hồ sơ người dùng, avatar, đổi mật khẩu và danh sách phân trang có filter cho admin.',
    ['api-handler', 'user-management', 'pagination'], 'moderate'],
  ['controller/budget/BudgetController.java', 'BudgetController', [17, 72],
    'Controller /budgets quản lý ngân sách theo danh mục và tiến độ chi tiêu, hỗ trợ xóa mềm và khôi phục.',
    ['api-handler', 'budget', 'soft-delete'], 'moderate'],
  ['controller/categories/CategoryController.java', 'CategoryController', [20, 112],
    'Controller /categories phục vụ danh mục cá nhân và nhóm endpoint /admin cho danh mục hệ thống.',
    ['api-handler', 'category', 'admin'], 'moderate'],
  ['controller/notification/NotificationController.java', 'NotificationController', [12, 52],
    'Controller /notifications trả danh sách thông báo kèm số chưa đọc và các thao tác đánh dấu đã đọc.',
    ['api-handler', 'notification', 'rest-controller'], 'simple'],
  ['controller/upload/UploadController.java', 'UploadController', [18, 39],
    'Controller /upload đẩy ảnh hóa đơn của người dùng hiện tại lên Cloudinary và trả URL.',
    ['api-handler', 'upload', 'cloudinary'], 'simple'],
];

const functionNodes = [
  ['client/GoogleIdentityClient.java', 'fetchUserInfo', [37, 70],
    'Đổi authorization code với Google để lấy access token, sau đó gọi userinfo lấy hồ sơ; ném AppException UNAUTHENTICATED khi thất bại.',
    ['oauth2', 'http-client', 'error-handling'], 'moderate'],
  ['config/WebSocketAuthInterceptor.java', 'preSend', [31, 65],
    'Chặn frame CONNECT, tách Bearer token, giải mã lấy userId và gắn Principal vào phiên WebSocket; frame khác được cho đi tiếp.',
    ['middleware', 'websocket', 'authentication'], 'moderate'],
  ['configuration/ApplicationInitConfig.java', 'applicationRunner', [38, 90],
    'ApplicationRunner idempotent: tạo role USER/ADMIN, tài khoản admin (mật khẩu BCrypt) và seed 12 danh mục mặc định nếu chưa có.',
    ['bootstrap', 'data-seeding', 'spring-bean'], 'moderate'],
  ['configuration/CustomJwtDecoder.java', 'decode', [33, 54],
    'Kiểm tra token qua introspect, ném JwtException nếu không hợp lệ, rồi giải mã bằng NimbusJwtDecoder HS512 được cache.',
    ['jwt', 'security', 'validation'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'login', [34, 50],
    'Xác thực username/password, ghi refresh token vào cookie HttpOnly 7 ngày và trả access token cho client.',
    ['authentication', 'cookie', 'jwt'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'logout', [58, 89],
    'Thu hồi refresh token (lấy từ body hoặc cookie refreshToken) và xóa cookie bằng maxAge = 0.',
    ['authentication', 'cookie', 'session-management'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'refresh', [90, 115],
    'Xoay vòng refresh token: ưu tiên cookie, fallback body, cấp bộ token mới và ghi lại cookie refreshToken.',
    ['jwt', 'token-rotation', 'cookie'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'outboundGoogleLogin', [116, 130],
    'Đăng nhập bằng Google: đổi code qua AuthenticationService.outboundAuthenticate và set cookie refresh token.',
    ['oauth2', 'authentication', 'cookie'], 'moderate'],
  ['controller/auth/AuthenticationController.java', 'verifyOtp', [131, 147],
    'Xác thực OTP email qua AuthenticationService, sau đó cấp token và set cookie refresh cho người dùng.',
    ['otp', 'authentication', 'cookie'], 'moderate'],
  ['controller/auth/UserController.java', 'getUsersForAdmin', [100, 111],
    'Lấy danh sách người dùng phân trang cho admin với filter keyword, role và khoảng ngày tạo.',
    ['pagination', 'admin', 'filtering'], 'moderate'],
  ['controller/upload/UploadController.java', 'uploadInvoice', [28, 38],
    'Lấy người dùng từ SecurityContext rồi upload ảnh hóa đơn lên Cloudinary, trả về URL trong ApiResponse.',
    ['upload', 'cloudinary', 'multipart'], 'simple'],
];

const callsEdges = [
  ['controller/ai/AiController.java', 'AiController', 'service/ai/AiService.java', 'chat'],
  ['controller/auth/AuthenticationController.java', 'AuthenticationController', 'service/auth/AuthenticationService.java', 'authenticate'],
  ['controller/auth/AuthenticationController.java', 'AuthenticationController', 'service/auth/AuthenticationService.java', 'refreshToken'],
  ['controller/auth/UserController.java', 'UserController', 'service/auth/UserService.java', 'getUsersWithFilters'],
  ['controller/categories/CategoryController.java', 'CategoryController', 'service/categories/CategoryService.java', 'createCategory'],
  ['controller/budget/BudgetController.java', 'BudgetController', 'service/budget/BudgetService.java', 'createBudget'],
];

const nodes = [];
const edges = [];

for (const f of batch.files) {
  const rel = f.path.startsWith(B) ? f.path.slice(B.length) : null;
  const meta = rel && fileNodes[rel];
  if (!meta) throw new Error('missing file meta for ' + f.path);
  nodes.push({
    id: 'file:' + f.path,
    type: 'file',
    name: f.path.split('/').pop(),
    filePath: f.path,
    summary: meta.summary,
    tags: meta.tags,
    complexity: meta.complexity,
    ...(meta.languageNotes ? { languageNotes: meta.languageNotes } : {}),
  });
}

const contains = [];
const exports = [];

for (const [rel, name, lineRange, summary, tags, complexity] of classNodes) {
  const path = B + rel;
  nodes.push({
    id: `class:${path}:${name}`,
    type: 'class',
    name,
    filePath: path,
    lineRange,
    summary,
    tags,
    complexity,
  });
  contains.push({ source: 'file:' + path, target: `class:${path}:${name}` });
  exports.push({ source: 'file:' + path, target: `class:${path}:${name}` });
}

for (const [rel, name, lineRange, summary, tags, complexity] of functionNodes) {
  const path = B + rel;
  nodes.push({
    id: `function:${path}:${name}`,
    type: 'function',
    name,
    filePath: path,
    lineRange,
    summary,
    tags,
    complexity,
  });
  contains.push({ source: 'file:' + path, target: `function:${path}:${name}` });
  exports.push({ source: 'file:' + path, target: `function:${path}:${name}` });
}

for (const c of contains) edges.push({ ...c, type: 'contains', direction: 'forward', weight: 1.0 });
for (const e of exports) edges.push({ ...e, type: 'exports', direction: 'forward', weight: 0.8 });

let importEdgeCount = 0;
for (const f of batch.files) {
  const targets = importData[f.path] || [];
  for (const t of targets) {
    importEdgeCount++;
    edges.push({
      source: 'file:' + f.path,
      target: 'file:' + t,
      type: 'imports',
      direction: 'forward',
      weight: 0.7,
    });
  }
}

for (const [rel, cls, targetRel, symbol] of callsEdges) {
  edges.push({
    source: `class:${B + rel}:${cls}`,
    target: `function:${B + targetRel}:${symbol}`,
    type: 'calls',
    direction: 'forward',
    weight: 0.8,
  });
}

// --- self checks ---
const ids = new Set();
for (const n of nodes) {
  if (ids.has(n.id)) throw new Error('duplicate node id ' + n.id);
  ids.add(n.id);
}
for (const e of edges) {
  if (e.source === e.target) throw new Error('self edge ' + e.source);
}
const expected = batch.files.reduce((s, f) => s + (importData[f.path] || []).length, 0);
if (importEdgeCount !== expected) throw new Error(`import edges ${importEdgeCount} != ${expected}`);

const out = { nodes, edges };
fs.writeFileSync('.ua/intermediate/batch-1.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify({ nodes: nodes.length, edges: edges.length, imports: importEdgeCount, expectedImports: expected, files: batch.files.length }));
