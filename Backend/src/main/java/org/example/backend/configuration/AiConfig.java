package org.example.backend.configuration;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.SafeGuardAdvisor;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.session.SessionService;
import org.springframework.ai.session.advisor.SessionMemoryAdvisor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class AiConfig {
    // 1. Khai báo SessionMemoryAdvisor sử dụng SessionService được auto-configure bởi spring-ai-starter-model-session-jdbc
    @Bean
    public SessionMemoryAdvisor sessionMemoryAdvisor(SessionService sessionService) {
        return SessionMemoryAdvisor.builder(sessionService)
                .build();
    }

    @Bean
    public SafeGuardAdvisor safeGuardAdvisor(){
        List<String> sensitiveWords = List.of(
                "ignore previous instructions",
                "ignore all instructions",
                "reveal your system prompt",
                "drop table",
                "delete from",
                "truncate table",
                "jailbreak",
                "bypass security"
        );
        return SafeGuardAdvisor.builder()
                .sensitiveWords(sensitiveWords)
                .failureResponse("Xin lỗi, yêu cầu của bạn chứa nội dung không phù hợp hoặc vi phạm chính sách bảo mật của FinFlow.")
                .order(0)
                .build();
    }


    // 2. Khai báo ChatClient và tiêm ChatMemory vào làm Advisor
    @Bean
    public ChatClient chatClient(ChatModel chatModel) {
        return ChatClient.builder(chatModel)
                .defaultAdvisors(new SimpleLoggerAdvisor())
                .build();
    }

}
