package com.memorybox.module.ai.service;

import com.memorybox.module.ai.dto.RagIndexStatusResponse;
import com.memorybox.module.diary.entity.Diary;

import java.time.LocalDate;
import java.util.List;

public interface DiaryVectorIndexService {

    void upsertDiary(Long userId, Diary diary, String plainContent);

    void removeDiary(Long userId, Long diaryId);

    List<VectorHit> searchRelevantChunks(Long userId, String question, int topK, double minScore);

    RagIndexStatusResponse getStatus(Long userId);

    RagIndexStatusResponse rebuildUserIndex(Long userId);

    record VectorHit(
            Long diaryId,
            Integer chunkIndex,
            Double score,
            String chunkText,
            String title,
            LocalDate diaryDate,
            String mood
    ) {}
}
