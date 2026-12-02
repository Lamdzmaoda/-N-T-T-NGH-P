package org.example.backend.configuration;

import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.google.genai.types.HttpRetryOptions;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.SafeGuardAdvisor;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.InMemoryChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.core.env.Environment;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class AiConfig {


    // 1. Khai báo bộ nhớ ChatMemory (Đã đổi tên hàm thành chatMemory)
    @Bean
    public ChatMemory chatMemory() {
        return MessageWindowChatMemory.builder()
                .chatMemoryRepository(new InMemoryChatMemoryRepository())
                .maxMessages(20)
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

    @Bean
    public Client googleGenAiClient(Environment env) {
        String key = env.getProperty("spring.ai.google.genai.api-key");
        return Client.builder()
                .apiKey(key)
                .httpOptions(HttpOptions.builder()
                        .timeout(25_000)
                        .retryOptions(HttpRetryOptions.builder()
                                .attempts(1)
                                .build())
                        .build())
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
