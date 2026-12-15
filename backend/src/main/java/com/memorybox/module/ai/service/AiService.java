package com.memorybox.module.ai.service;

import com.memorybox.module.ai.dto.*;

public interface AiService {

    PolishResponse polish(Long userId, PolishRequest request);

    EmotionResponse analyzeEmotion(Long userId, EmotionRequest request);

    TagSuggestResponse suggestTags(Long userId, TagSuggestRequest request);

    SummaryResponse generateSummary(Long userId, SummaryRequest request);

    ChatResponse chat(Long userId, ChatRequest request);

    DiaryInsightResponse generateDiaryInsight(Long userId, DiaryInsightRequest request);

    RagIndexStatusResponse getRagStatus(Long userId);

    RagIndexStatusResponse rebuildRagIndex(Long userId);
}
