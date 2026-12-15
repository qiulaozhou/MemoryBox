package com.memorybox.module.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ChatRequest {

    @NotBlank(message = "消息不能为空")
    private String message;

    private List<ChatMessage> history = new ArrayList<>();

    @Data
    public static class ChatMessage {
        private String role;
        private String content;
    }
}
