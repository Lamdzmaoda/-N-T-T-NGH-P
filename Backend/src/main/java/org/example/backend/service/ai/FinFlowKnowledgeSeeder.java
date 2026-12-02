package org.example.backend.service.ai;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FinFlowKnowledgeSeeder implements ApplicationRunner {

    VectorStore vectorStore;

    private String deterministicId(String key) {
        return UUID.nameUUIDFromBytes(key.getBytes(StandardCharsets.UTF_8)).toString();
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            List<Document> knowledgeDocs = List.of(
                    new Document(
                            deterministicId("playbook-health-ratios"),
                            """
                            Playbook Chấm điểm Sức khỏe Tài chính Cá nhân (CFP Benchmarks):
                            1. Tỷ lệ Tiết kiệm ròng = (Thu nhập - Chi tiêu) / Thu nhập:
                               - >= 20%: Tốt, dòng tiền khỏe mạnh.
                               - 10% đến < 20%: Trung bình, cần rà soát lại các khoản chi mong muốn.
                               - < 10% hoặc âm: Cảnh báo đỏ, đang thâm hụt hoặc không có biên độ an toàn.
                            2. Tỷ lệ Gánh nặng Lãi vay / Thu nhập:
                               - Tổng tiền lãi vay ước tính hàng tháng > 15% thu nhập hoặc có khoản nợ QUÁ HẠN là mức rủi ro cao, cần ưu tiên dồn dòng tiền xử lý ngay.
                            3. Khi đánh giá tổng thể cho người dùng, luôn tính rõ các tỷ lệ % này từ số liệu thật thay vì nhận xét chung chung.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "health_ratios")
                    ),
                    new Document(
                            deterministicId("playbook-foo-priority"),
                            """
                            Tháp Ưu tiên Tài chính Cá nhân 5 Tầng (Financial Order of Operations - FOO):
                            - Tầng 1 (Sinh tồn & Tránh phạt): Đảm bảo chi phí thiết yếu và thanh toán tối thiểu đúng hạn mọi khoản nợ để không phát sinh phạt quá hạn.
                            - Tầng 2 (Cắt máu lãi cao): Tất toán các khoản vay/thẻ tín dụng có lãi suất cao (>= 12% - 15%/năm) trước khi nghĩ tới tích lũy dài hạn.
                            - Tầng 3 (Đệm an toàn): Xây dựng Quỹ khẩn cấp đủ 3 đến 6 tháng chi tiêu thiết yếu.
                            - Tầng 4 (Kiểm soát ngân sách): Giữ các danh mục chi không vượt ngưỡng 80% ngân sách tháng, cắt rò rỉ chi tiêu linh hoạt.
                            - Tầng 5 (Tăng trưởng): Tăng nạp cho các Mục tiêu Tiết kiệm (SavingGoal) trung/dài hạn.
                            Khi người dùng hỏi "tôi nên làm gì trước với số tiền dư hiện tại?", hãy chiếu đúng theo tháp 5 tầng này.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "priority_framework")
                    ),
                    new Document(
                            deterministicId("finflow-rule-50-30-20"),
                            """
                            Playbook Quy tắc phân bổ dòng tiền 50/30/20:
                            - 50% thu nhập cho Nhu cầu thiết yếu (Needs: Ăn uống cơ bản, Hóa đơn & Tiện ích, Di chuyển, Sức khỏe, Giáo dục).
                            - 30% thu nhập cho Mong muốn cá nhân (Wants: Giải trí, Mua sắm không thiết yếu, cafe/ăn ngoài).
                            - 20% thu nhập cho Tiết kiệm, Quỹ khẩn cấp và Trả nợ gốc.
                            Khi tư vấn, hãy gom cơ cấu chi tiêu tháng thật từ getCategoryExpenseBreakdown đối chiếu với tỷ lệ 50/30/20 để chỉ rõ nhóm nào đang phình to và nên cắt bao nhiêu VNĐ.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "budgeting_rule")
                    ),
                    new Document(
                            deterministicId("finflow-emergency-fund"),
                            """
                            Playbook Xây dựng Quỹ khẩn cấp (Emergency Fund):
                            - Mức chuẩn: 3 đến 6 tháng chi phí sinh hoạt thiết yếu (người độc thân, thu nhập ổn định) hoặc 6 đến 12 tháng (có gia đình hoặc thu nhập biến động).
                            - Cách tính số tiền mục tiêu: lấy tổng chi tiêu thiết yếu trung bình/tháng nhân với số tháng mục tiêu.
                            - Cách triển khai trên FinFlow: tạo một Mục tiêu Tiết kiệm (SavingGoal) riêng hoặc tách vào Ví có tắt 'Tính vào tổng' để không tiêu nhầm.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "emergency_fund")
                    ),
                    new Document(
                            deterministicId("finflow-debt-strategy"),
                            """
                            Playbook Chiến lược Xử lý Nợ & Tín dụng (Avalanche vs Snowball & Credit Utilization):
                            1. Tỷ lệ sử dụng hạn mức thẻ tín dụng (Credit Utilization = Dư nợ / Hạn mức):
                               - An toàn: <= 30% hạn mức.
                               - Cảnh báo: > 70% hạn mức (rủi ro mất cân đối thanh khoản và lãi kép cao).
                            2. Phương pháp Tuyết lở (Debt Avalanche): Ưu tiên trả dứt khoản nợ có LÃI SUẤT (%/năm) cao nhất trước -> tối ưu toán học, tiết kiệm nhiều tiền lãi nhất.
                            3. Phương pháp Quả cầu tuyết (Debt Snowball): Ưu tiên trả khoản có DƯ NỢ nhỏ nhất trước -> tạo động lực tâm lý nhanh và giải phóng bớt đầu mối nợ hàng tháng.
                            Khi người dùng có dữ liệu từ getDebtLoansOverview, hãy tính tiền lãi tiết kiệm được và đề xuất rõ nên chọn Avalanche hay Snowball kèm thứ tự từng khoản nợ cụ thể.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "debt_strategy")
                    ),
                    new Document(
                            deterministicId("playbook-budget-overspending"),
                            """
                            Playbook Xử lý Ngân sách Chạm ngưỡng 80% / Vượt 100%:
                            - Khi getBudgetStatus báo 'CẢNH BÁO SẮP ĐẦY' hoặc 'ĐÃ VƯỢT NGÂN SÁCH':
                              1. Đối chiếu Top 3 khoản chi lớn nhất từ getMonthOverMonthComparison để phân biệt chi đột xuất 1 lần (y tế, sửa xe) với rò rỉ thói quen (ăn uống ngoài, mua sắm).
                              2. Tính ngân sách khả dụng còn lại chia đều cho số ngày còn lại trong tháng để đưa ra hạn mức chi/ngày cụ thể.
                              3. Đề xuất bù đắp phần vượt bằng cách siết các danh mục thuộc nhóm Mong muốn (Wants) thay vì rút từ Quỹ khẩn cấp hoặc quẹt thêm Thẻ tín dụng.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "budget_overspending")
                    ),
                    new Document(
                            deterministicId("finflow-guide-wallets"),
                            """
                            Hướng dẫn tính năng Ví của tôi (/wallets) trên FinFlow:
                            - FinFlow hỗ trợ 5 loại ví: Tiền mặt (CASH), Ngân hàng (BANK), Ví điện tử (E_WALLET), Sổ tiết kiệm (SAVING) và Thẻ tín dụng (CREDIT).
                            - Công tắc 'Tính vào tổng': Khi tắt 'Tính vào tổng' trên một ví, số dư ví đó không cộng vào Tổng tài sản khả dụng; người dùng có thể bật/tắt nhanh ngay trên thẻ ví ở trang /wallets.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "guide_wallets")
                    ),
                    new Document(
                            deterministicId("finflow-guide-saving-goals"),
                            """
                            Hướng dẫn tính năng Mục tiêu Tiết kiệm (SavingGoal) trên FinFlow:
                            - Mỗi Mục tiêu Tiết kiệm liên kết 1-1 với một Ví Tiết kiệm chuyên dụng (WalletType.SAVING).
                            - Nạp hoặc rút tiền mục tiêu được hạch toán bằng Chuyển khoản nội bộ (TRANSFER) để không làm sai lệch tổng thu/chi.
                            - Khi hoàn tất và dùng tiền mua sắm thực tế, dùng tính năng Hoàn thành (Fulfill) để ghi nhận khoản Chi tiêu (EXPENSE).
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "guide_saving_goals")
                    ),
                    new Document(
                            deterministicId("finflow-guide-transactions"),
                            """
                            Hướng dẫn tính năng Giao dịch, Hóa đơn và Xuất Excel (/transactions) trên FinFlow:
                            - Hỗ trợ lọc 8 tiêu chí: Từ khóa, Loại (Thu/Chi/Chuyển tiền), Ví, Danh mục, Từ ngày - Đến ngày, Khoảng tiền tối thiểu - tối đa.
                            - Hỗ trợ đính kèm ảnh hóa đơn lên Cloudinary và Xuất Excel (.xlsx) theo đúng bộ lọc đang chọn.
                            - Giao dịch khi xóa sẽ vào Thùng rác (xóa mềm) và hoàn trả số dư ví; có thể Khôi phục hoặc Xóa vĩnh viễn.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "guide_transactions")
                    ),
                    new Document(
                            deterministicId("finflow-guide-debt-loans"),
                            """
                            Hướng dẫn tính năng Khoản vay & Tín dụng (/debts) trên FinFlow:
                            - Hỗ trợ 2 loại: Hạn mức quay vòng (CREDIT_LINE - thẻ tín dụng/ví trả sau) và Vay trả góp/cố định (TERM_LOAN).
                            - Mỗi khoản vay gắn 1-1 với một Ví Tín dụng (WalletType.CREDIT) không cộng vào Tổng tài sản thực, nhưng giao dịch chi tiêu bằng ví vay vẫn tính vào Chi tiêu tháng và Ngân sách.
                            - Khi ghi nhận trả nợ, hệ thống tách Tiền Gốc (TRANSFER tránh tính trùng chi tiêu) và Tiền Lãi (EXPENSE danh mục 'Trả lãi vay'), kèm hỗ trợ tạo mã VietQR Napas 247.
                            """,
                            Map.of("scope", "FINFLOW_KB", "topic", "guide_debt_loans")
                    )
            );

            vectorStore.add(knowledgeDocs);
            log.info("Đã nạp {} tài liệu tri thức tài chính FinFlow vào Qdrant Vector DB", knowledgeDocs.size());
        } catch (Exception e) {
            log.warn("Không thể nạp dữ liệu vào Qdrant lúc khởi động: {}", e.getMessage());
        }
    }
}