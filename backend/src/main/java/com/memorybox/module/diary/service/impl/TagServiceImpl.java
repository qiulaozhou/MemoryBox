package com.memorybox.module.diary.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.memorybox.common.exception.BusinessException;
import com.memorybox.module.diary.dto.CreateTagRequest;
import com.memorybox.module.diary.dto.TagResponse;
import com.memorybox.module.diary.dto.UpdateTagRequest;
import com.memorybox.module.diary.entity.Tag;
import com.memorybox.module.diary.mapper.TagMapper;
import com.memorybox.module.diary.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TagServiceImpl implements TagService {

    private final TagMapper tagMapper;
    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional
    public TagResponse createTag(Long userId, CreateTagRequest request) {
        LambdaQueryWrapper<Tag> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Tag::getUserId, userId)
                .eq(Tag::getName, request.getName());
        Tag existingTag = tagMapper.selectOne(queryWrapper);

        if (existingTag != null) {
            throw BusinessException.of("标签名称已存在");
        }

        Tag tag = new Tag();
        tag.setUserId(userId);
        tag.setName(request.getName());
        tag.setColor(request.getColor() != null ? request.getColor() : "#3B82F6");
        tag.setIcon(request.getIcon());
        tag.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        tag.setIsPreset(false);

        tagMapper.insert(tag);

        return convertToTagResponse(tag);
    }

    @Override
    public List<TagResponse> getUserTags(Long userId) {
        List<Tag> tags = tagMapper.selectUserTagsWithCount(userId);
        return tags.stream().map(this::convertToTagResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public TagResponse updateTag(Long userId, Long tagId, UpdateTagRequest request) {
        Tag tag = tagMapper.selectOne(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getId, tagId)
                .eq(Tag::getUserId, userId));

        if (tag == null) {
            throw BusinessException.notFound("标签不存在");
        }

        if (request.getName() != null) {
            LambdaQueryWrapper<Tag> queryWrapper = new LambdaQueryWrapper<>();
            queryWrapper.eq(Tag::getUserId, userId)
                    .eq(Tag::getName, request.getName())
                    .ne(Tag::getId, tagId);
            Tag existingTag = tagMapper.selectOne(queryWrapper);

            if (existingTag != null) {
                throw BusinessException.of("标签名称已存在");
            }

            tag.setName(request.getName());
        }

        if (request.getColor() != null) {
            tag.setColor(request.getColor());
        }
        if (request.getIcon() != null) {
            tag.setIcon(request.getIcon());
        }
        if (request.getSortOrder() != null) {
            tag.setSortOrder(request.getSortOrder());
        }

        tagMapper.updateById(tag);

        return convertToTagResponse(tag);
    }

    @Override
    @Transactional
    public void deleteTag(Long userId, Long tagId) {
        Tag tag = tagMapper.selectOne(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getId, tagId)
                .eq(Tag::getUserId, userId));

        if (tag == null) {
            throw BusinessException.notFound("标签不存在");
        }

        jdbcTemplate.update("DELETE FROM diary_tags WHERE tag_id = ?", tagId);
        tagMapper.deleteById(tagId);
    }

    private TagResponse convertToTagResponse(Tag tag) {
        TagResponse response = new TagResponse();
        BeanUtils.copyProperties(tag, response);
        return response;
    }
}
