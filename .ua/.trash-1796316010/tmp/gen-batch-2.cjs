const fs = require('fs');
const path = require('path');

const ROOT = 'F:/DOANTOTNGHIEP';
const batches = JSON.parse(fs.readFileSync(path.join(ROOT, '.ua/intermediate/batches.json'), 'utf8'));
const batch = batches.batches.find((b) => b.batchIndex === 2);
const importData = batch.batchImportData;

/* ---------------- FILE NODES ---------------- */
const files = [
  {
    path: 'Backend/src/main/java/org/example/backend/dto/response/notification/NotificationResponse.java',
    summary: 'DTO phản hồi một thông báo gửi về client, chứa tiêu đề, nội dung, loại thông báo, trạng thái đã đọc và actionUrl để frontend điều hướng.',
    tags: ['dto', 'notification', 'serialization', 'response'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/dto/response/upload/UploadResponse.java',
    summary: 'DTO tối giản bọc duy nhất URL công khai trả về sau khi upload file lên Cloudinary.',
    tags: ['dto', 'upload', 'serialization', 'response'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/Budget.java',
    summary: 'Entity JPA ánh xạ bảng budgets: hạn mức chi tiêu theo user + category + tháng/năm, kèm unique constraint 4 cột, cờ xóa mềm và hai cờ chống spam cảnh báo 80%/100%.',
    tags: ['entity', 'data-model', 'budget', 'soft-delete'],
    complexity: 'moderate',
    languageNotes: 'Dùng Lombok @Builder.Default để giữ giá trị mặc định false cho cờ chống spam, @UniqueConstraint đặt tại @Table thay vì @Column để khóa tổ hợp (user, category, month, year).',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/Category.java',
    summary: 'Entity JPA ánh xạ bảng categories, phân biệt danh mục hệ thống (user = null, isDefault = true) với danh mục riêng của từng user, có cờ isActive để ẩn thay vì xóa cứng.',
    tags: ['entity', 'data-model', 'category', 'master-data'],
    complexity: 'simple',
    languageNotes: 'Khóa ngoại user_id cho phép nullable để biểu diễn danh mục dùng chung toàn hệ thống.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/Notification.java',
    summary: 'Entity JPA lưu thông báo trong bảng notifications, gắn với user, phân loại bằng NotificationType, có cờ isRead và actionUrl phục vụ hiển thị chuông thông báo.',
    tags: ['entity', 'data-model', 'notification'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/RBAC/Role.java',
    summary: 'Entity RBAC định nghĩa vai trò với khóa chính là tên role, liên kết nhiều-nhiều tới Permission và lưu dấu thời gian tạo/cập nhật.',
    tags: ['entity', 'data-model', 'rbac', 'security'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/User/EmailVerification.java',
    summary: 'Entity lưu mã OTP 6 số gửi tới email kèm thời điểm hết hạn và cờ isUsed, phục vụ luồng xác thực email khi đăng ký tài khoản.',
    tags: ['entity', 'data-model', 'authentication', 'otp'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/User/InvalidatedToken.java',
    summary: 'Entity blacklist JWT đã đăng xuất với khóa chính là jti của token và expiryTime, cho phép dọn dẹp bản ghi sau khi token hết hạn.',
    tags: ['entity', 'data-model', 'jwt', 'security'],
    complexity: 'simple',
    languageNotes: 'Khóa chính lấy từ jti của JWT nên không dùng @GeneratedValue.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/User/ProfileUser.java',
    summary: 'Entity hồ sơ mở rộng của người dùng (avatar_url, bio) quan hệ one-to-one với User, tách khỏi bảng users để giữ dữ liệu xác thực gọn nhẹ.',
    tags: ['entity', 'data-model', 'user-profile'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/User/User.java',
    summary: 'Entity JPA trung tâm ánh xạ người dùng: thông tin đăng nhập, trạng thái kích hoạt/khóa, cờ xác thực email, provider (NORMAL/GOOGLE), tập Role và hồ sơ ProfileUser.',
    tags: ['entity', 'data-model', 'user', 'security'],
    complexity: 'moderate',
    languageNotes: 'Ánh xạ @ManyToMany Set<Role> và @OneToOne(mappedBy = "user", fetch = LAZY) với cascade ALL cho profile; dùng @JsonFormat cho ngày sinh.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/entity/ai/AiDailyUsage.java',
    summary: 'Entity đếm số lượt gọi AI trong ngày theo user (chat/scan), có unique constraint user_id + usage_date đóng vai trò bộ đếm quota của module AI.',
    tags: ['entity', 'data-model', 'ai', 'quota'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/enums/CategoryType.java',
    summary: 'Enum hai loại danh mục: EXPENSE (chi tiêu) và INCOME (thu nhập), được lưu dạng STRING trong bảng categories.',
    tags: ['enum', 'type-definition', 'category'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/enums/NotificationType.java',
    summary: 'Enum liệt kê 9 loại thông báo (cảnh báo/vượt ngân sách, lời mời kết bạn và nhóm, chi tiêu nhóm, nhắc thanh toán, tin nhắn, hệ thống, xác nhận công nợ) kèm quy ước màu hiển thị.',
    tags: ['enum', 'type-definition', 'notification'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/event/listener/BudgetAlertListener.java',
    summary: 'Listener hướng sự kiện: sau khi một giao dịch chi tiêu được commit, tính lại tổng chi theo danh mục trong tháng, so với hạn mức ngân sách rồi lưu thông báo và đẩy cảnh báo realtime qua WebSocket.',
    tags: ['event-handler', 'budget', 'websocket', 'notification', 'service'],
    complexity: 'complex',
    languageNotes: 'Dùng @TransactionalEventListener(phase = AFTER_COMMIT) kết hợp @Transactional(REQUIRES_NEW) để tách xử lý cảnh báo khỏi transaction gốc của TransactionService.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/exception/AppException.java',
    summary: 'Runtime exception của ứng dụng mang theo ErrorCode (và dữ liệu tùy chọn) để tầng xử lý lỗi chuyển thành HTTP response thống nhất.',
    tags: ['exception', 'error-handling', 'utility'],
    complexity: 'simple',
    languageNotes: 'Kế thừa RuntimeException nên không bắt buộc khai báo throws ở mọi tầng gọi.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/exception/GlobalExceptionHandle.java',
    summary: '@RestControllerAdvice gom mọi exception về một định dạng ApiResponse duy nhất: RuntimeException, ResponseStatusException, AppException, lỗi phân quyền và lỗi validate @Valid được ánh xạ sang ErrorCode.',
    tags: ['exception-handler', 'api-handler', 'validation', 'error-handling'],
    complexity: 'moderate',
    languageNotes: 'Đọc defaultMessage của lỗi validate rồi unwrap(ConstraintViolation.class) để lấy tham số {min} và nội suy vào message của ErrorCode.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/mapper/auth/UserMapper.java',
    summary: 'Interface MapStruct chuyển đổi User ↔ UserRequest/UserResponse (map avatar_url và bio từ profile sang avatarUrl/bio) và cập nhật User tại chỗ từ UserUpdateRequest.',
    tags: ['mapper', 'serialization', 'user'],
    complexity: 'simple',
    languageNotes: 'MapStruct với componentModel = "spring"; @Mapping(target = "roles", ignore = true) để không ghi đè phân quyền khi update.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/mapper/categories/CategoryMapper.java',
    summary: 'Interface MapStruct chuyển đổi hai chiều giữa CategoryRequest/CategoryResponse và entity Category.',
    tags: ['mapper', 'serialization', 'category'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/ai/AiDailyUsageRepository.java',
    summary: 'Repository Spring Data cho AiDailyUsage, bổ sung truy vấn có khóa bi quan (PESSIMISTIC_WRITE) để trừ quota AI một cách nguyên tử khi có request đồng thời.',
    tags: ['repository', 'data-access', 'ai', 'concurrency'],
    complexity: 'simple',
    languageNotes: '@Lock(LockModeType.PESSIMISTIC_WRITE) trên @Query thủ công để tránh race condition khi tăng bộ đếm quota.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/auth/EmailVerificationRepository.java',
    summary: 'Repository tra cứu OTP còn hiệu lực theo email + mã và lấy OTP gần nhất chưa sử dụng của một email.',
    tags: ['repository', 'data-access', 'authentication'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/auth/InvalidatedTokenRepository.java',
    summary: 'Repository CRUD cho bảng token JWT đã bị vô hiệu hóa (blacklist), dùng khi logout và refresh token.',
    tags: ['repository', 'data-access', 'jwt'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/auth/RoleRepository.java',
    summary: 'Repository CRUD cho entity Role (khóa chính là tên role), dùng khi khởi tạo tài khoản và gán quyền.',
    tags: ['repository', 'data-access', 'rbac'],
    complexity: 'simple',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/auth/UserRepository.java',
    summary: 'Repository người dùng: tra cứu theo username/email, kiểm tra tồn tại và truy vấn JPQL findUsersWithFilters lọc theo keyword, role, khoảng ngày tạo kèm phân trang cho trang admin.',
    tags: ['repository', 'data-access', 'pagination', 'user'],
    complexity: 'moderate',
    languageNotes: 'Dùng text block cho @Query JPQL, kết hợp điều kiện (:param IS NULL OR ...) để lọc tùy chọn và trả về Page<User> với Pageable.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/budget/BudgetRepository.java',
    summary: 'Repository ngân sách: truy vấn theo user + tháng/năm (JOIN FETCH category), theo category, kiểm tra tồn tại theo category và lấy danh sách bản ghi đã xóa mềm — tất cả đều lọc isDeleted.',
    tags: ['repository', 'data-access', 'budget', 'soft-delete'],
    complexity: 'simple',
    languageNotes: 'Điều kiện xóa mềm viết dạng (b.isDeleted IS NULL OR b.isDeleted = false) để bao phủ cả dữ liệu cũ chưa có giá trị.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/repository/notification/NotificationRepository.java',
    summary: 'Repository thông báo: lấy danh sách mới nhất của user, đếm số chưa đọc và câu lệnh UPDATE hàng loạt để đánh dấu đã đọc tất cả.',
    tags: ['repository', 'data-access', 'notification'],
    complexity: 'simple',
    languageNotes: '@Modifying + @Query UPDATE cho phép cập nhật hàng loạt chỉ với một câu SQL thay vì load từng entity.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/ai/AiRateLimiter.java',
    summary: 'Bộ giới hạn tần suất cho module AI: cửa sổ trượt theo phút (10 chat/phút, 5 scan/phút) kết hợp quota theo ngày (30 chat, 10 scan) lưu trong DB với khóa bi quan.',
    tags: ['rate-limiting', 'service', 'ai', 'concurrency'],
    complexity: 'moderate',
    languageNotes: 'Sliding window bằng Deque<Long> timestamp trong ConcurrentHashMap, đồng bộ trên chính deque; quota ngày dùng transaction + khóa PESSIMISTIC_WRITE.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/ai/AiService.java',
    summary: 'Service lõi của trợ lý tài chính AI: chat đồng bộ, stream phản hồi qua SSE, dựng prompt kèm ngữ cảnh danh mục và tools, đọc/xóa lịch sử hội thoại, quét hóa đơn bằng model vision và chặn prompt jailbreak.',
    tags: ['service', 'ai', 'streaming', 'spring-ai', 'validation'],
    complexity: 'complex',
    languageNotes: 'Spring AI ChatClient + SseEmitter + Reactor (Disposable/Schedulers) cho streaming; dùng SafeGuardAdvisor, ChatMemory và danh sách JAILBREAK_PATTERNS để lọc input.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/auth/AuthenticationService.java',
    summary: 'Service xác thực: đăng nhập bằng username/email, phát hành và làm mới JWT (HS256), introspect/verify token, đăng xuất bằng blacklist, đăng nhập Google OAuth2 và xác thực email bằng OTP.',
    tags: ['service', 'authentication', 'jwt', 'security', 'oauth2'],
    complexity: 'complex',
    languageNotes: 'Dùng Nimbus JOSE (SignedJWT/MACVerifier) cho JWT, @Value cho khóa và thời hạn token, @NonFinal để inject qua field.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/auth/UserService.java',
    summary: 'Service quản lý người dùng: đăng ký kèm OTP xác thực email, cập nhật hồ sơ, upload avatar qua Cloudinary, đổi mật khẩu, khóa/mở tài khoản, xóa và lọc danh sách người dùng có phân trang cho admin.',
    tags: ['service', 'user', 'authentication', 'pagination'],
    complexity: 'complex',
    languageNotes: 'Kết hợp @PreAuthorize/@PostAuthorize của Spring Security với Pageable cho danh sách admin.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/budget/BudgetService.java',
    summary: 'Service ngân sách: tạo/cập nhật/xóa mềm/khôi phục hạn mức theo danh mục và tháng, đồng thời tính tiến độ chi tiêu thực tế so với hạn mức cho từng ngân sách.',
    tags: ['service', 'budget', 'business-logic', 'soft-delete'],
    complexity: 'complex',
    languageNotes: 'Tận dụng unique key gồm cả bản ghi xóa mềm để "tái sinh" ngân sách cũ thay vì tạo bản ghi trùng.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/categories/CategoryService.java',
    summary: 'Service danh mục: CRUD danh mục cá nhân, quản lý danh mục hệ thống dành cho admin, xóa mềm/khôi phục và kiểm tra ràng buộc với giao dịch, ngân sách trước khi xóa.',
    tags: ['service', 'category', 'soft-delete', 'admin'],
    complexity: 'moderate',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/email/EmailService.java',
    summary: 'Service gửi email OTP dạng HTML qua JavaMailSender tới người dùng khi đăng ký hoặc yêu cầu xác thực lại email.',
    tags: ['service', 'email', 'notification'],
    complexity: 'simple',
    languageNotes: 'Dùng MimeMessageHelper với nội dung HTML dựng bằng text block và String.formatted() để chèn mã OTP.',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/notification/NotificationService.java',
    summary: 'Service thông báo: lấy danh sách kèm số lượng chưa đọc, đánh dấu đã đọc (một hoặc tất cả), tạo thông báo mới và map entity sang DTO phục vụ cả REST lẫn WebSocket.',
    tags: ['service', 'notification', 'websocket'],
    complexity: 'moderate',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/service/upload/CloudinaryService.java',
    summary: 'Service upload ảnh lên Cloudinary: kiểm tra MIME cho phép, ghi đè theo publicId, phân thư mục finflow/* và dùng chung cho avatar lẫn ảnh hóa đơn.',
    tags: ['service', 'upload', 'cloudinary', 'validation'],
    complexity: 'moderate',
  },
  {
    path: 'Backend/src/main/java/org/example/backend/validator/DobConstraint.java',
    summary: 'Annotation tự định nghĩa (Jakarta Validation constraint) để validate ngày sinh với tham số tuổi tối thiểu, được xử lý bởi DobValidator.',
    tags: ['validation', 'annotation', 'custom-constraint'],
    complexity: 'simple',
    languageNotes: 'Khai báo @Constraint(validatedBy = DobValidator.class) cùng các thuộc tính message/groups/payload theo chuẩn Bean Validation.',
  },
];

/* ---------------- CLASS NODES ---------------- */
const classes = [
  {
    path: files[0].path,
    name: 'NotificationResponse',
    lines: [8, 21],
    summary: 'DTO bất biến (Lombok @Builder) đại diện một thông báo trả về cho client, dùng chung cho REST API và payload WebSocket.',
    tags: ['dto', 'notification', 'serialization'],
    complexity: 'simple',
  },
  {
    path: files[1].path,
    name: 'UploadResponse',
    lines: [4, 11],
    summary: 'DTO một trường chứa URL file sau khi upload thành công.',
    tags: ['dto', 'upload', 'response'],
    complexity: 'simple',
  },
  {
    path: files[2].path,
    name: 'Budget',
    lines: [13, 69],
    summary: 'Entity ngân sách theo tháng: liên kết User và Category, lưu amount, month, year, cờ notifiedAt80/notifiedAt100 chống spam cảnh báo và các trường audit/xóa mềm.',
    tags: ['entity', 'data-model', 'budget'],
    complexity: 'moderate',
  },
  {
    path: files[3].path,
    name: 'Category',
    lines: [11, 45],
    summary: 'Entity danh mục thu/chi với tên, icon, màu sắc, cờ isDefault (danh mục hệ thống) và isActive (ẩn tạm).',
    tags: ['entity', 'data-model', 'category'],
    complexity: 'simple',
  },
  {
    path: files[4].path,
    name: 'Notification',
    lines: [10, 50],
    summary: 'Entity thông báo gắn với user, gồm tiêu đề, nội dung, NotificationType, cờ isRead, actionUrl và thời điểm tạo.',
    tags: ['entity', 'data-model', 'notification'],
    complexity: 'simple',
  },
  {
    path: files[5].path,
    name: 'Role',
    lines: [12, 30],
    summary: 'Entity vai trò RBAC với khóa chính là tên và tập Permission liên kết nhiều-nhiều.',
    tags: ['entity', 'data-model', 'rbac'],
    complexity: 'simple',
  },
  {
    path: files[6].path,
    name: 'EmailVerification',
    lines: [8, 33],
    summary: 'Entity bản ghi OTP xác thực email: mã 6 số, thời điểm hết hạn, cờ isUsed và createdAt để tra cứu mã còn hiệu lực.',
    tags: ['entity', 'data-model', 'otp'],
    complexity: 'simple',
  },
  {
    path: files[7].path,
    name: 'InvalidatedToken',
    lines: [12, 27],
    summary: 'Entity blacklist token JWT với id là jti, expiryTime dùng để biết khi nào có thể xóa bản ghi.',
    tags: ['entity', 'data-model', 'jwt'],
    complexity: 'simple',
  },
  {
    path: files[8].path,
    name: 'ProfileUser',
    lines: [11, 31],
    summary: 'Entity hồ sơ người dùng one-to-one với User, chứa avatar_url và bio.',
    tags: ['entity', 'data-model', 'user-profile'],
    complexity: 'simple',
  },
  {
    path: files[9].path,
    name: 'User',
    lines: [16, 53],
    summary: 'Entity người dùng trung tâm: thông tin đăng nhập, isActive, provider, isEmailVerified, tập Role và ProfileUser.',
    tags: ['entity', 'data-model', 'user'],
    complexity: 'moderate',
  },
  {
    path: files[10].path,
    name: 'AiDailyUsage',
    lines: [11, 47],
    summary: 'Entity bộ đếm quota AI theo ngày của một user, gồm chatCount và scanCount với unique constraint (user_id, usage_date).',
    tags: ['entity', 'data-model', 'ai'],
    complexity: 'simple',
  },
  {
    path: files[11].path,
    name: 'CategoryType',
    lines: [3, 6],
    summary: 'Enum phân loại danh mục thành EXPENSE và INCOME.',
    tags: ['enum', 'type-definition', 'category'],
    complexity: 'simple',
  },
  {
    path: files[12].path,
    name: 'NotificationType',
    lines: [3, 13],
    summary: 'Enum các loại thông báo nghiệp vụ (ngân sách, nhóm, công nợ, hệ thống) dùng để phân loại và tô màu thông báo ở frontend.',
    tags: ['enum', 'type-definition', 'notification'],
    complexity: 'simple',
  },
  {
    path: files[13].path,
    name: 'BudgetAlertListener',
    lines: [39, 175],
    summary: 'Component lắng nghe TransactionCreatedEvent để tính tổng chi theo danh mục trong tháng và phát cảnh báo 80%/100% qua Notification + WebSocket, có cờ chống spam.',
    tags: ['event-handler', 'budget', 'websocket', 'service'],
    complexity: 'complex',
  },
  {
    path: files[14].path,
    name: 'AppException',
    lines: [3, 34],
    summary: 'Runtime exception mang ErrorCode và dữ liệu kèm theo, là kiểu lỗi nghiệp vụ chuẩn của toàn bộ backend.',
    tags: ['exception', 'error-handling', 'runtime-exception'],
    complexity: 'simple',
  },
  {
    path: files[15].path,
    name: 'GlobalExceptionHandle',
    lines: [16, 87],
    summary: 'Controller advice tập trung xử lý ngoại lệ và chuẩn hóa ApiResponse cho toàn bộ REST API.',
    tags: ['exception-handler', 'api-handler', 'error-handling'],
    complexity: 'moderate',
  },
  {
    path: files[16].path,
    name: 'UserMapper',
    lines: [12, 20],
    summary: 'Mapper MapStruct chuyển đổi giữa User và các DTO request/response của module auth.',
    tags: ['mapper', 'serialization', 'user'],
    complexity: 'simple',
  },
  {
    path: files[17].path,
    name: 'CategoryMapper',
    lines: [10, 15],
    summary: 'Mapper MapStruct chuyển đổi CategoryRequest/CategoryResponse ↔ Category.',
    tags: ['mapper', 'serialization', 'category'],
    complexity: 'simple',
  },
  {
    path: files[18].path,
    name: 'AiDailyUsageRepository',
    lines: [14, 25],
    summary: 'Interface repository cho bảng ai_daily_usage, có biến thể truy vấn khóa bi quan phục vụ trừ quota an toàn.',
    tags: ['repository', 'data-access', 'ai'],
    complexity: 'simple',
  },
  {
    path: files[19].path,
    name: 'EmailVerificationRepository',
    lines: [10, 15],
    summary: 'Interface repository cho bảng email verification với hai truy vấn dẫn xuất theo email, otp, isUsed và expiryTime.',
    tags: ['repository', 'data-access', 'authentication'],
    complexity: 'simple',
  },
  {
    path: files[20].path,
    name: 'InvalidatedTokenRepository',
    lines: [7, 10],
    summary: 'Interface JpaRepository cho blacklist token, không bổ sung truy vấn tùy chỉnh.',
    tags: ['repository', 'data-access', 'jwt'],
    complexity: 'simple',
  },
  {
    path: files[21].path,
    name: 'RoleRepository',
    lines: [7, 10],
    summary: 'Interface JpaRepository cho entity Role, dùng để tra cứu role khi gán quyền cho user.',
    tags: ['repository', 'data-access', 'rbac'],
    complexity: 'simple',
  },
  {
    path: files[22].path,
    name: 'UserRepository',
    lines: [14, 38],
    summary: 'Interface repository người dùng gồm các truy vấn dẫn xuất và findUsersWithFilters (JPQL + phân trang) phục vụ tra cứu và trang quản trị.',
    tags: ['repository', 'data-access', 'pagination'],
    complexity: 'moderate',
  },
  {
    path: files[23].path,
    name: 'BudgetRepository',
    lines: [12, 25],
    summary: 'Interface repository ngân sách với các truy vấn theo user/category/tháng và danh sách ngân sách đã xóa mềm để khôi phục.',
    tags: ['repository', 'data-access', 'budget'],
    complexity: 'simple',
  },
  {
    path: files[24].path,
    name: 'NotificationRepository',
    lines: [13, 24],
    summary: 'Interface repository thông báo, bao gồm truy vấn đếm chưa đọc và câu UPDATE hàng loạt markAllAsRead.',
    tags: ['repository', 'data-access', 'notification'],
    complexity: 'simple',
  },
  {
    path: files[25].path,
    name: 'AiRateLimiter',
    lines: [20, 100],
    summary: 'Component giới hạn tần suất AI theo phút (in-memory) và theo ngày (DB), cung cấp API kiểm tra quota và trạng thái quota.',
    tags: ['rate-limiting', 'service', 'ai'],
    complexity: 'moderate',
  },
  {
    path: files[26].path,
    name: 'AiService',
    lines: [49, 324],
    summary: 'Service trung tâm của trợ lý AI: điều phối ChatClient, memory, tools, rate limiter và xử lý cả chat đồng bộ lẫn stream SSE cùng tính năng quét hóa đơn.',
    tags: ['service', 'ai', 'streaming'],
    complexity: 'complex',
  },
  {
    path: files[27].path,
    name: 'AuthenticationService',
    lines: [47, 346],
    summary: 'Service xác thực và phát hành JWT, xử lý OAuth2 Google, logout bằng blacklist và xác thực email OTP.',
    tags: ['service', 'authentication', 'jwt'],
    complexity: 'complex',
  },
  {
    path: files[28].path,
    name: 'UserService',
    lines: [44, 204],
    summary: 'Service nghiệp vụ người dùng: đăng ký, cập nhật hồ sơ, avatar, mật khẩu, khóa tài khoản và danh sách phân trang cho admin.',
    tags: ['service', 'user', 'pagination'],
    complexity: 'complex',
  },
  {
    path: files[29].path,
    name: 'BudgetService',
    lines: [36, 231],
    summary: 'Service quản lý ngân sách và tính toán tiến độ chi tiêu theo danh mục trong tháng.',
    tags: ['service', 'budget', 'business-logic'],
    complexity: 'complex',
  },
  {
    path: files[30].path,
    name: 'CategoryService',
    lines: [25, 155],
    summary: 'Service quản lý danh mục cá nhân và danh mục hệ thống, kèm kiểm tra ràng buộc trước khi xóa.',
    tags: ['service', 'category', 'admin'],
    complexity: 'moderate',
  },
  {
    path: files[31].path,
    name: 'EmailService',
    lines: [14, 56],
    summary: 'Service dựng và gửi email HTML chứa mã OTP qua JavaMailSender.',
    tags: ['service', 'email', 'notification'],
    complexity: 'simple',
  },
  {
    path: files[32].path,
    name: 'NotificationService',
    lines: [24, 109],
    summary: 'Service nghiệp vụ thông báo: đọc danh sách, đánh dấu đã đọc, tạo mới và chuyển entity sang DTO.',
    tags: ['service', 'notification', 'websocket'],
    complexity: 'moderate',
  },
  {
    path: files[33].path,
    name: 'CloudinaryService',
    lines: [19, 90],
    summary: 'Service tích hợp Cloudinary để upload ảnh (avatar, hóa đơn) với kiểm tra định dạng và ghi đè theo publicId.',
    tags: ['service', 'upload', 'cloudinary'],
    complexity: 'moderate',
  },
];

/* ---------------- FUNCTION NODES ---------------- */
const funcs = [
  // BudgetAlertListener
  {
    path: files[13].path,
    name: 'handleTransactionCreated',
    lines: [54, 135],
    summary: 'Xử lý sự kiện giao dịch mới: bỏ qua giao dịch không phải EXPENSE hoặc không có danh mục, tính tổng chi của danh mục trong tháng rồi phát cảnh báo khi vượt 100% hoặc đạt từ 80%.',
    tags: ['event-handler', 'budget', 'business-logic'],
    complexity: 'complex',
    calls: [{ path: files[13].path, name: 'sendAndSaveAlert' }],
  },
  {
    path: files[13].path,
    name: 'sendAndSaveAlert',
    lines: [140, 174],
    summary: 'Lưu Notification, bật cờ chống spam notifiedAt80/notifiedAt100 trên Budget và đẩy payload NotificationResponse tới kênh /user/{id}/queue/notifications qua WebSocket.',
    tags: ['notification', 'websocket', 'side-effect'],
    complexity: 'moderate',
    calls: [{ path: files[32].path, name: 'createNotification' }],
  },
  // GlobalExceptionHandle
  {
    path: files[15].path,
    name: 'handlingRAppException',
    lines: [37, 46],
    summary: 'Chuyển AppException thành ResponseEntity<ApiResponse> với code, message và HTTP status lấy từ ErrorCode, kèm result là dữ liệu đính kèm.',
    tags: ['exception-handler', 'api-handler', 'error-mapping'],
    complexity: 'simple',
  },
  {
    path: files[15].path,
    name: 'handlingRAccessException',
    lines: [47, 57],
    summary: 'Trả về ApiResponse lỗi UNAUTHORIZED khi Spring Security từ chối quyền (AuthorizationDeniedException).',
    tags: ['exception-handler', 'security', 'authorization'],
    complexity: 'simple',
  },
  {
    path: files[15].path,
    name: 'handlingMethodArgumentNotValidException',
    lines: [58, 78],
    summary: 'Bắt lỗi validate @Valid: đọc defaultMessage của field error, ánh xạ sang ErrorCode và nội suy tham số {min} từ ConstraintDescriptor để trả thông báo thân thiện.',
    tags: ['exception-handler', 'validation', 'error-mapping'],
    complexity: 'moderate',
  },
  // AiRateLimiter
  {
    path: files[25].path,
    name: 'checkChatLimit',
    lines: [34, 39],
    summary: 'Kiểm tra hạn mức gọi chat: áp dụng giới hạn theo phút rồi trừ quota chat trong ngày.',
    tags: ['rate-limiting', 'ai', 'validation'],
    complexity: 'simple',
    calls: [
      { path: files[25].path, name: 'checkMinuteLimit' },
      { path: files[25].path, name: 'consumeDailyQuota' },
    ],
  },
  {
    path: files[25].path,
    name: 'checkScanLimit',
    lines: [40, 44],
    summary: 'Kiểm tra hạn mức quét hóa đơn: giới hạn theo phút rồi trừ quota scan trong ngày.',
    tags: ['rate-limiting', 'ai', 'validation'],
    complexity: 'simple',
    calls: [
      { path: files[25].path, name: 'checkMinuteLimit' },
      { path: files[25].path, name: 'consumeDailyQuota' },
    ],
  },
  {
    path: files[25].path,
    name: 'getQuotaStatus',
    lines: [45, 63],
    summary: 'Trả về AiQuotaResponse với hạn mức, số đã dùng và số còn lại trong ngày của cả chat và scan (tạo bản ghi rỗng nếu chưa dùng).',
    tags: ['ai', 'quota', 'read-model'],
    complexity: 'moderate',
  },
  {
    path: files[25].path,
    name: 'checkMinuteLimit',
    lines: [64, 77],
    summary: 'Cài đặt cửa sổ trượt theo phút bằng Deque timestamp trong ConcurrentHashMap, ném AppException khi vượt ngưỡng cho phép.',
    tags: ['rate-limiting', 'concurrency', 'utility'],
    complexity: 'moderate',
  },
  {
    path: files[25].path,
    name: 'consumeDailyQuota',
    lines: [78, 99],
    summary: 'Tăng bộ đếm chat hoặc scan trong ngày của user với khóa bi quan (PESSIMISTIC_WRITE) và chặn khi vượt quota ngày.',
    tags: ['quota', 'concurrency', 'persistence'],
    complexity: 'moderate',
  },
  // AiService
  {
    path: files[26].path,
    name: 'chat',
    lines: [72, 106],
    summary: 'Xử lý chat đồng bộ: kiểm tra quota, lấy user từ SecurityContext, dựng prompt và gọi ChatClient, có xử lý retry khi câu trả lời rỗng.',
    tags: ['ai', 'business-logic', 'spring-ai'],
    complexity: 'moderate',
    calls: [
      { path: files[25].path, name: 'checkChatLimit' },
      { path: files[26].path, name: 'buildChatRequestSpec' },
    ],
  },
  {
    path: files[26].path,
    name: 'streamChat',
    lines: [108, 196],
    summary: 'Stream phản hồi AI qua SseEmitter: đẩy từng đoạn token về client, theo dõi trạng thái huấn luyện/hủy bằng AtomicBoolean và dọn subscription khi hoàn tất hoặc timeout.',
    tags: ['ai', 'streaming', 'sse'],
    complexity: 'complex',
    calls: [
      { path: files[25].path, name: 'checkChatLimit' },
      { path: files[26].path, name: 'buildChatRequestSpec' },
    ],
  },
  {
    path: files[26].path,
    name: 'buildChatRequestSpec',
    lines: [198, 243],
    summary: 'Dựng ChatClientRequestSpec: system prompt về tài chính cá nhân, ngữ cảnh danh mục của user, lịch sử hội thoại theo userId, tools và SafeGuardAdvisor.',
    tags: ['ai', 'prompt-engineering', 'spring-ai'],
    complexity: 'complex',
  },
  {
    path: files[26].path,
    name: 'getChatHistory',
    lines: [245, 258],
    summary: 'Đọc ChatMemory của user hiện tại và chuyển các message thành DTO lịch sử hội thoại cho frontend.',
    tags: ['ai', 'chat-memory', 'read-model'],
    complexity: 'simple',
  },
  {
    path: files[26].path,
    name: 'scanReceipt',
    lines: [269, 317],
    summary: 'Kiểm tra kích thước (≤5MB) và MIME ảnh hóa đơn, mã hóa ảnh và gửi cho model vision để trích xuất số tiền, danh mục, ngày giao dịch.',
    tags: ['ai', 'vision', 'validation'],
    complexity: 'moderate',
    calls: [{ path: files[25].path, name: 'checkScanLimit' }],
  },
  // AuthenticationService
  {
    path: files[27].path,
    name: 'authenticate',
    lines: [68, 96],
    summary: 'Đăng nhập bằng username hoặc email: so khớp mật khẩu BCrypt, chặn tài khoản chưa xác thực email (tự động gửi lại OTP) và trả về cặp access/refresh token.',
    tags: ['authentication', 'jwt', 'business-logic'],
    complexity: 'moderate',
    calls: [
      { path: files[27].path, name: 'resendOtp' },
      { path: files[27].path, name: 'generateAccessToken' },
      { path: files[27].path, name: 'generateRefreshToken' },
    ],
  },
  {
    path: files[27].path,
    name: 'introspect',
    lines: [98, 109],
    summary: 'Kiểm tra token còn hợp lệ hay không và trả về IntrospectResponse cho client/API gateway.',
    tags: ['authentication', 'jwt', 'token-validation'],
    complexity: 'simple',
    calls: [{ path: files[27].path, name: 'verifyToken' }],
  },
  {
    path: files[27].path,
    name: 'logout',
    lines: [111, 135],
    summary: 'Đăng xuất: xác thực chữ ký token và đưa jti vào bảng invalidated_tokens nếu token chưa hết hạn.',
    tags: ['authentication', 'jwt', 'security'],
    complexity: 'moderate',
  },
  {
    path: files[27].path,
    name: 'outboundAuthenticate',
    lines: [141, 181],
    summary: 'Đăng nhập bằng Google: đổi authorization code lấy thông tin người dùng qua GoogleIdentityClient, tự tạo user provider=GOOGLE kèm ProfileUser nếu chưa tồn tại rồi phát hành token.',
    tags: ['oauth2', 'authentication', 'integration'],
    complexity: 'complex',
  },
  {
    path: files[27].path,
    name: 'refreshToken',
    lines: [183, 212],
    summary: 'Làm mới token theo cơ chế rotation: xác thực refresh token, blacklist token cũ và cấp cặp token mới.',
    tags: ['authentication', 'jwt', 'security'],
    complexity: 'moderate',
    calls: [
      { path: files[27].path, name: 'verifyToken' },
      { path: files[27].path, name: 'generateAccessToken' },
      { path: files[27].path, name: 'generateRefreshToken' },
    ],
  },
  {
    path: files[27].path,
    name: 'extractUserIdFromToken',
    lines: [214, 225],
    summary: 'Giải mã JWT, kiểm tra hợp lệ rồi tra user theo subject để trả về userId; ném UNAUTHENTICATED nếu thất bại.',
    tags: ['jwt', 'utility', 'authentication'],
    complexity: 'simple',
    calls: [{ path: files[27].path, name: 'verifyToken' }],
  },
  {
    path: files[27].path,
    name: 'verifyEmailOtp',
    lines: [227, 250],
    summary: 'Xác thực email bằng OTP còn hiệu lực: đánh dấu OTP đã dùng, bật isEmailVerified và cấp ngay cặp token cho người dùng.',
    tags: ['authentication', 'otp', 'business-logic'],
    complexity: 'moderate',
    calls: [
      { path: files[27].path, name: 'generateAccessToken' },
      { path: files[27].path, name: 'generateRefreshToken' },
    ],
  },
  {
    path: files[27].path,
    name: 'resendOtp',
    lines: [251, 268],
    summary: 'Sinh OTP 6 số mới có hiệu lực 5 phút, lưu EmailVerification và gửi lại email cho người dùng chưa xác thực.',
    tags: ['otp', 'email', 'authentication'],
    complexity: 'moderate',
    calls: [{ path: files[31].path, name: 'sendOtpEmail' }],
  },
  {
    path: files[27].path,
    name: 'signToken',
    lines: [270, 281],
    summary: 'Ký JWT từ JWTClaimsSet bằng HMAC-SHA256 với khóa SIGNER_KEY và trả về chuỗi token.',
    tags: ['jwt', 'security', 'utility'],
    complexity: 'simple',
  },
  {
    path: files[27].path,
    name: 'generateAccessToken',
    lines: [283, 295],
    summary: 'Tạo access token chứa subject là username, userId, scope từ role/permission và thời hạn cấu hình.',
    tags: ['jwt', 'authentication', 'utility'],
    complexity: 'simple',
  },
  {
    path: files[27].path,
    name: 'generateRefreshToken',
    lines: [297, 307],
    summary: 'Tạo refresh token với jti ngẫu nhiên, subject là username và thời hạn dài hơn access token.',
    tags: ['jwt', 'authentication', 'utility'],
    complexity: 'simple',
  },
  {
    path: files[27].path,
    name: 'buildScope',
    lines: [309, 319],
    summary: 'Ghép toàn bộ permission của các role mà user sở hữu thành chuỗi scope phân tách bằng khoảng trắng để nhúng vào JWT.',
    tags: ['rbac', 'jwt', 'utility'],
    complexity: 'simple',
  },
  {
    path: files[27].path,
    name: 'verifyToken',
    lines: [321, 345],
    summary: 'Xác thực chữ ký và thời hạn của JWT (tùy chọn chấp nhận token hết hạn cho refresh) đồng thời kiểm tra blacklist trước khi trả về SignedJWT.',
    tags: ['jwt', 'security', 'validation'],
    complexity: 'moderate',
  },
  // UserService
  {
    path: files[28].path,
    name: 'createUser',
    lines: [60, 101],
    summary: 'Đăng ký tài khoản mới: kiểm tra trùng username/email, mã hóa mật khẩu, gán role USER, tạo ProfileUser và gửi OTP xác thực email.',
    tags: ['user', 'authentication', 'business-logic'],
    complexity: 'complex',
    calls: [{ path: files[31].path, name: 'sendOtpEmail' }],
  },
  {
    path: files[28].path,
    name: 'updateUser',
    lines: [121, 135],
    summary: 'Cập nhật thông tin cá nhân của user qua MapStruct (bỏ qua roles) rồi trả về UserResponse sau khi lưu.',
    tags: ['user', 'crud', 'profile-update'],
    complexity: 'simple',
  },
  {
    path: files[28].path,
    name: 'uploadAvatar',
    lines: [136, 151],
    summary: 'Upload avatar lên Cloudinary với publicId là userId (ghi đè ảnh cũ) rồi lưu URL vào ProfileUser, tạo profile nếu chưa có.',
    tags: ['upload', 'user-profile', 'integration'],
    complexity: 'moderate',
    calls: [{ path: files[33].path, name: 'uploadFile' }],
  },
  {
    path: files[28].path,
    name: 'updatePassword',
    lines: [153, 167],
    summary: 'Đổi mật khẩu: xác thực mật khẩu hiện tại bằng PasswordEncoder rồi mã hóa và lưu mật khẩu mới.',
    tags: ['authentication', 'security', 'user'],
    complexity: 'moderate',
  },
  {
    path: files[28].path,
    name: 'toggleUserStatus',
    lines: [179, 188],
    summary: 'Khóa hoặc mở khóa tài khoản bằng cách đảo cờ isActive của user.',
    tags: ['user', 'admin', 'crud'],
    complexity: 'simple',
  },
  {
    path: files[28].path,
    name: 'getUsersWithFilters',
    lines: [189, 203],
    summary: 'Truy vấn danh sách người dùng có phân trang theo keyword, role và khoảng ngày tạo, phục vụ trang quản trị.',
    tags: ['pagination', 'search', 'admin'],
    complexity: 'moderate',
  },
  // BudgetService
  {
    path: files[29].path,
    name: 'createBudget',
    lines: [47, 93],
    summary: 'Tạo ngân sách cho danh mục chi tiêu trong tháng: chặn tháng đã qua, chặn danh mục thu nhập và tái sử dụng bản ghi đã xóa mềm theo unique key (user, category, month, year).',
    tags: ['budget', 'business-logic', 'validation'],
    complexity: 'complex',
  },
  {
    path: files[29].path,
    name: 'getBudgetProgress',
    lines: [94, 130],
    summary: 'Tổng hợp chi tiêu thực tế theo danh mục trong tháng rồi trả về danh sách tiến độ ngân sách sắp xếp giảm dần theo phần trăm đã dùng.',
    tags: ['budget', 'reporting', 'business-logic'],
    complexity: 'complex',
  },
  {
    path: files[29].path,
    name: 'updateBudget',
    lines: [132, 147],
    summary: 'Cập nhật số tiền hạn mức của một ngân sách thuộc user hiện tại (kiểm tra quyền sở hữu và chưa bị xóa).',
    tags: ['budget', 'crud', 'business-logic'],
    complexity: 'moderate',
  },
  {
    path: files[29].path,
    name: 'deleteBudget',
    lines: [149, 158],
    summary: 'Xóa mềm ngân sách bằng cách bật isDeleted và ghi deletedAt.',
    tags: ['budget', 'soft-delete', 'data-lifecycle'],
    complexity: 'simple',
  },
  {
    path: files[29].path,
    name: 'restoreBudget',
    lines: [161, 171],
    summary: 'Khôi phục ngân sách đã xóa mềm và đặt lại các cờ cảnh báo để có thể thông báo lại.',
    tags: ['budget', 'soft-delete', 'data-lifecycle'],
    complexity: 'simple',
  },
  {
    path: files[29].path,
    name: 'calculateProgress',
    lines: [184, 198],
    summary: 'Tính số tiền đã chi của một danh mục trong tháng từ danh sách giao dịch chi tiêu của user.',
    tags: ['budget', 'calculation', 'utility'],
    complexity: 'moderate',
  },
  {
    path: files[29].path,
    name: 'mapToProgressResponse',
    lines: [200, 230],
    summary: 'Ánh xạ Budget cùng số tiền đã chi sang BudgetProgressResponse, kèm phần trăm, số còn lại và trạng thái an toàn/cảnh báo/vượt.',
    tags: ['budget', 'mapper', 'reporting'],
    complexity: 'moderate',
  },
  // CategoryService
  {
    path: files[30].path,
    name: 'createCategory',
    lines: [36, 47],
    summary: 'Tạo danh mục cá nhân cho user hiện tại, chặn trùng tên (không phân biệt hoa thường) và đánh dấu isDefault = false.',
    tags: ['category', 'crud', 'validation'],
    complexity: 'simple',
  },
  {
    path: files[30].path,
    name: 'updateCategory',
    lines: [54, 71],
    summary: 'Cập nhật danh mục cá nhân (không cho sửa danh mục hệ thống) và kiểm tra tên mới có bị trùng với danh mục khác.',
    tags: ['category', 'crud', 'validation'],
    complexity: 'moderate',
  },
  {
    path: files[30].path,
    name: 'createSystemCategory',
    lines: [80, 96],
    summary: 'Tạo danh mục mặc định dùng chung toàn hệ thống (user = null, isDefault = true) dành cho admin.',
    tags: ['category', 'admin', 'master-data'],
    complexity: 'moderate',
  },
  {
    path: files[30].path,
    name: 'updateSystemCategory',
    lines: [97, 111],
    summary: 'Cập nhật thông tin danh mục hệ thống theo id dành cho admin.',
    tags: ['category', 'admin', 'master-data'],
    complexity: 'moderate',
  },
  {
    path: files[30].path,
    name: 'deleteCategory',
    lines: [114, 128],
    summary: 'Xóa mềm danh mục cá nhân sau khi kiểm tra không còn giao dịch hay ngân sách đang tham chiếu tới.',
    tags: ['category', 'soft-delete', 'validation'],
    complexity: 'moderate',
  },
  // EmailService
  {
    path: files[31].path,
    name: 'sendOtpEmail',
    lines: [21, 55],
    summary: 'Dựng MimeMessage HTML với mã OTP 6 số theo nhận diện thương hiệu FinFlow và gửi qua JavaMailSender, ném RuntimeException nếu gửi thất bại.',
    tags: ['email', 'notification', 'integration'],
    complexity: 'moderate',
  },
  // NotificationService
  {
    path: files[32].path,
    name: 'getMyNotifications',
    lines: [34, 51],
    summary: 'Lấy danh sách thông báo mới nhất của user hiện tại kèm số lượng chưa đọc để hiển thị badge trên chuông thông báo.',
    tags: ['notification', 'read-model', 'unread-count'],
    complexity: 'moderate',
  },
  {
    path: files[32].path,
    name: 'markAsRead',
    lines: [56, 65],
    summary: 'Đánh dấu một thông báo là đã đọc, chỉ cho phép với thông báo thuộc user đang đăng nhập.',
    tags: ['notification', 'crud', 'state-change'],
    complexity: 'simple',
  },
  {
    path: files[32].path,
    name: 'createNotification',
    lines: [80, 93],
    summary: 'Tạo và lưu Notification mới cho user, được BudgetAlertListener dùng để phát cảnh báo ngân sách.',
    tags: ['notification', 'persistence', 'side-effect'],
    complexity: 'moderate',
  },
  {
    path: files[32].path,
    name: 'mapToResponse',
    lines: [98, 108],
    summary: 'Chuyển entity Notification sang NotificationResponse để trả về REST hoặc đẩy qua WebSocket.',
    tags: ['notification', 'mapper', 'serialization'],
    complexity: 'simple',
  },
  // CloudinaryService
  {
    path: files[33].path,
    name: 'uploadFile',
    lines: [30, 58],
    summary: 'Upload file ảnh lên Cloudinary: kiểm tra rỗng và MIME cho phép, đặt folder finflow/{folderName}, ghi đè theo publicId và trả về secure_url.',
    tags: ['upload', 'cloudinary', 'integration'],
    complexity: 'moderate',
  },
  {
    path: files[33].path,
    name: 'uploadInvoice',
    lines: [62, 89],
    summary: 'Upload ảnh hóa đơn của user vào thư mục finflow/invoices với kiểm tra kích thước/định dạng trước khi gửi lên Cloudinary.',
    tags: ['upload', 'cloudinary', 'invoice'],
    complexity: 'moderate',
  },
];

/* ---------------- BUILD NODES ---------------- */
const nodes = [];
for (const f of files) {
  const n = {
    id: 'file:' + f.path,
    type: 'file',
    name: f.path.split('/').pop(),
    filePath: f.path,
    summary: f.summary,
    tags: f.tags,
    complexity: f.complexity,
  };
  if (f.languageNotes) n.languageNotes = f.languageNotes;
  nodes.push(n);
}
for (const c of classes) {
  nodes.push({
    id: 'class:' + c.path + ':' + c.name,
    type: 'class',
    name: c.name,
    filePath: c.path,
    lineRange: c.lines,
    summary: c.summary,
    tags: c.tags,
    complexity: c.complexity,
  });
}
for (const fn of funcs) {
  nodes.push({
    id: 'function:' + fn.path + ':' + fn.name,
    type: 'function',
    name: fn.name,
    filePath: fn.path,
    lineRange: fn.lines,
    summary: fn.summary,
    tags: fn.tags,
    complexity: fn.complexity,
  });
}

/* ---------------- BUILD EDGES ---------------- */
const edges = [];
const filePaths = new Set(files.map((f) => f.path));
let expectedImports = 0;

// imports: 1:1 with batchImportData
for (const f of files) {
  const targets = importData[f.path] || [];
  expectedImports += targets.length;
  for (const t of targets) {
    edges.push({ source: 'file:' + f.path, target: 'file:' + t, type: 'imports', direction: 'forward', weight: 0.7 });
  }
}
// contains + exports
for (const c of classes) {
  edges.push({ source: 'file:' + c.path, target: 'class:' + c.path + ':' + c.name, type: 'contains', direction: 'forward', weight: 1.0 });
  edges.push({ source: 'file:' + c.path, target: 'class:' + c.path + ':' + c.name, type: 'exports', direction: 'forward', weight: 0.8 });
}
const fnIds = new Set();
for (const fn of funcs) {
  const id = 'function:' + fn.path + ':' + fn.name;
  if (fnIds.has(id)) throw new Error('duplicate function node ' + id);
  fnIds.add(id);
  edges.push({ source: 'file:' + fn.path, target: id, type: 'contains', direction: 'forward', weight: 1.0 });
}
// calls
for (const fn of funcs) {
  for (const call of fn.calls || []) {
    const target = 'function:' + call.path + ':' + call.name;
    if (!fnIds.has(target)) throw new Error('calls target missing node: ' + target);
    edges.push({ source: 'function:' + fn.path + ':' + fn.name, target, type: 'calls', direction: 'forward', weight: 0.8 });
  }
}

// sanity: no self edges, no duplicate ids
const seen = new Set();
for (const n of nodes) {
  if (seen.has(n.id)) throw new Error('duplicate node id ' + n.id);
  seen.add(n.id);
}
for (const e of edges) {
  if (e.source === e.target) throw new Error('self edge ' + e.source);
}

/* ---------------- PARTITION ---------------- */
const sortedPaths = files.map((f) => f.path).sort();
// contiguous alphabetical chunking that respects <=60 nodes and <=120 edges per part
const partGroups = [
  sortedPaths.slice(0, 14),
  sortedPaths.slice(14, 25),
  sortedPaths.slice(25, 28),
  sortedPaths.slice(28),
];

let totals = { nodes: nodes.length, edges: edges.length };
const report = [];
partGroups.forEach((group, idx) => {
  const gset = new Set(group);
  const partNodes = nodes.filter((n) => gset.has(n.filePath));
  const partNodeIds = new Set(partNodes.map((n) => n.id));
  const partEdges = edges.filter((e) => partNodeIds.has(e.source));
  const file = path.join(ROOT, '.ua/intermediate/batch-2-part-' + (idx + 1) + '.json');
  fs.writeFileSync(file, JSON.stringify({ nodes: partNodes, edges: partEdges }, null, 1), 'utf8');
  report.push({ part: idx + 1, files: group.length, nodes: partNodes.length, edges: partEdges.length, file });
});

console.log('files:', files.length, 'classes:', classes.length, 'functions:', funcs.length);
console.log('TOTAL nodes:', totals.nodes, 'edges:', totals.edges, 'expectedImports:', expectedImports);
const actualImports = edges.filter((e) => e.type === 'imports').length;
console.log('imports edges:', actualImports, actualImports === expectedImports ? 'MATCH' : 'MISMATCH');
console.log(JSON.stringify(report, null, 1));
