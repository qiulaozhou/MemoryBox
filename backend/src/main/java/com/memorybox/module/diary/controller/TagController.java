package com.memorybox.module.diary.controller;

import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.diary.dto.CreateTagRequest;
import com.memorybox.module.diary.dto.TagResponse;
import com.memorybox.module.diary.dto.UpdateTagRequest;
import com.memorybox.module.diary.service.TagService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tags")
@RequiredArgsConstructor
public class TagController {

    private final TagService tagService;

    @PostMapping
    public Result<TagResponse> createTag(@Valid @RequestBody CreateTagRequest request) {
        Long userId = SecurityUtil.getCurrentUserId();
        TagResponse tag = tagService.createTag(userId, request);
        return Result.success(tag);
    }

    @GetMapping
    public Result<List<TagResponse>> getUserTags() {
        Long userId = SecurityUtil.getCurrentUserId();
        List<TagResponse> tags = tagService.getUserTags(userId);
        return Result.success(tags);
    }

    @PutMapping("/{id}")
    public Result<TagResponse> updateTag(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTagRequest request) {
        Long userId = SecurityUtil.getCurrentUserId();
        TagResponse tag = tagService.updateTag(userId, id, request);
        return Result.success(tag);
    }

    @DeleteMapping("/{id}")
    public Result<String> deleteTag(@PathVariable Long id) {
        Long userId = SecurityUtil.getCurrentUserId();
        tagService.deleteTag(userId, id);
        return Result.success("删除成功");
    }
}
