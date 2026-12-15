package com.memorybox.module.ai.controller;

import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.ai.dto.*;
import com.memorybox.module.ai.service.AiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @PostMapping("/polish")
    public Result<PolishResponse> polish(@Valid @RequestBody PolishRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.polish(userId, request));
    }

    @PostMapping("/emotion")
    public Result<EmotionResponse> analyzeEmotion(@Valid @RequestBody EmotionRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.analyzeEmotion(userId, request));
    }

    @PostMapping("/tag-suggest")
    public Result<TagSuggestResponse> suggestTags(@Valid @RequestBody TagSuggestRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.suggestTags(userId, request));
    }

    @PostMapping("/summary")
    public Result<SummaryResponse> generateSummary(@Valid @RequestBody SummaryRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.generateSummary(userId, request));
    }

    @PostMapping("/chat")
    public Result<ChatResponse> chat(@Valid @RequestBody ChatRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.chat(userId, request));
    }

    @PostMapping("/diary-insight")
    public Result<DiaryInsightResponse> diaryInsight(@Valid @RequestBody DiaryInsightRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.generateDiaryInsight(userId, request));
    }

    @GetMapping("/rag/status")
    public Result<RagIndexStatusResponse> getRagStatus() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.getRagStatus(userId));
    }

    @PostMapping("/rag/rebuild")
    public Result<RagIndexStatusResponse> rebuildRagIndex() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(aiService.rebuildRagIndex(userId));
    }
}
