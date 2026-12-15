package com.memorybox.module.diary.service;

import com.memorybox.module.diary.dto.CreateTagRequest;
import com.memorybox.module.diary.dto.TagResponse;
import com.memorybox.module.diary.dto.UpdateTagRequest;

import java.util.List;

public interface TagService {

    /**
     * 创建标签
     */
    TagResponse createTag(Long userId, CreateTagRequest request);

    /**
     * 获取用户的所有标签
     */
    List<TagResponse> getUserTags(Long userId);

    /**
     * 更新标签
     */
    TagResponse updateTag(Long userId, Long tagId, UpdateTagRequest request);

    /**
     * 删除标签
     */
    void deleteTag(Long userId, Long tagId);
}
