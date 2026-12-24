package org.example.backend.controller.ai;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.ai.AiChatRequest;
import org.example.backend.dto.request.ai.RenameAiSessionRequest;
import org.example.backend.dto.response.ai.*;
import org.example.backend.service.ai.AiService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "AI Assistant", description = "Trợ lý tài chính PFT AI (An toàn Read-Only, Preview & Confirm, Qdrant RAG, Vision OCR)")
public class AiController {

    AiService aiService;

    @PostMapping("/chat")
    @Operation(summary = "Trò chuyện với trợ lý PFT AI",
            description = "Hỏi đáp số liệu thực tế, tra cứu kho tri thức Qdrant hoặc bóc tách bản nháp giao dịch để người dùng xác nhận")
    public ApiResponse<AiChatResponse> chat(@RequestBody @Valid AiChatRequest request) {
        return ApiResponse.<AiChatResponse>builder()
                .result(aiService.chat(request))
                .build();
    }
    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Chat streaming realtime (SSE) với trợ lý PFT AI",
            description = "Đẩy từng token phản hồi theo thời gian thực qua Server-Sent Events (event: chunk / done / error)")
    public SseEmitter streamChat(@RequestBody @Valid AiChatRequest request) {
        return aiService.streamChat(request);
    }

    @GetMapping("/history")
    @Operation(summary = "Lấy lịch sử hội thoại AI của người dùng hiện tại")
    public ApiResponse<List<AiMessageItem>> getHistory() {
        return ApiResponse.<List<AiMessageItem>>builder()
                .result(aiService.getChatHistory())
                .build();
    }

    @DeleteMapping("/history")
    @Operation(summary = "Xóa lịch sử trò chuyện để bắt đầu phiên mới")
    public ApiResponse<Void> clearHistory() {
        aiService.clearChatHistory();
        return ApiResponse.<Void>builder()
                .message("Đã làm mới cuộc trò chuyện")
                .build();
    }

    @PostMapping(value = "/scan-receipt", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Quét ảnh hóa đơn bằng Gemini Vision",
            description = "Phân tích ảnh hóa đơn (<= 5MB, JPEG/PNG/WEBP) để điền sẵn số tiền, cửa hàng và danh mục")
    public ApiResponse<ReceiptScanResponse> scanReceipt(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "sessionId", required = false) String sessionId) throws IOException {
        return ApiResponse.<ReceiptScanResponse>builder()
                .result(aiService.scanReceipt(file, sessionId))
                .build();
    }
    @GetMapping("/quota")
    @Operation(summary = "Xem số lượt hỏi và quét hóa đơn AI còn lại trong ngày")
    public ApiResponse<AiQuotaResponse> getQuota() {
        return ApiResponse.<AiQuotaResponse>builder()
                .result(aiService.getQuota())
                .build();
    }
    @GetMapping("/sessions")
    @Operation(summary = "Lấy danh sách phiên trò chuyện AI của người dùng hiện tại")
    public ApiResponse<List<AiSessionResponse>> getSessions() {
        return ApiResponse.<List<AiSessionResponse>>builder()
                .result(aiService.getSessions())
                .build();
    }

    @PostMapping("/sessions")
    @Operation(summary = "Tạo phiên trò chuyện AI mới")
    public ApiResponse<AiSessionResponse> createSession() {
        return ApiResponse.<AiSessionResponse>builder()
                .result(aiService.createSession())
                .build();
    }

    @PatchMapping("/sessions/{sessionId}")
    @Operation(summary = "Đổi tên phiên trò chuyện AI")
    public ApiResponse<AiSessionResponse> renameSession(
            @PathVariable String sessionId,
            @RequestBody @Valid RenameAiSessionRequest request) {
        return ApiResponse.<AiSessionResponse>builder()
                .result(aiService.renameSession(sessionId, request.getTitle()))
                .build();
    }

    @DeleteMapping("/sessions/{sessionId}")
    @Operation(summary = "Xóa phiên trò chuyện AI")
    public ApiResponse<Void> deleteSession(@PathVariable String sessionId) {
        aiService.deleteSession(sessionId);
        return ApiResponse.<Void>builder()
                .message("Đã xóa phiên trò chuyện")
                .build();
    }

    @GetMapping("/sessions/{sessionId}/messages")
    @Operation(summary = "Lấy lịch sử tin nhắn của một phiên trò chuyện AI")
    public ApiResponse<List<AiMessageItem>> getSessionMessages(@PathVariable String sessionId) {
        return ApiResponse.<List<AiMessageItem>>builder()
                .result(aiService.getSessionMessages(sessionId))
                .build();
    }
}
