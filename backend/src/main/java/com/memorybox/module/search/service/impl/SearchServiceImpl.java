package com.memorybox.module.search.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.memorybox.common.util.DiaryCryptoUtil;
import com.memorybox.module.diary.dto.DiaryImageResponse;
import com.memorybox.module.diary.dto.TagResponse;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.entity.DiaryImage;
import com.memorybox.module.diary.entity.Tag;
import com.memorybox.module.diary.mapper.DiaryImageMapper;
import com.memorybox.module.diary.mapper.DiaryMapper;
import com.memorybox.module.diary.mapper.TagMapper;
import com.memorybox.module.search.dto.SearchRequest;
import com.memorybox.module.search.dto.SearchResponse;
import com.memorybox.module.search.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchServiceImpl implements SearchService {

    private final DiaryMapper diaryMapper;
    private final DiaryImageMapper diaryImageMapper;
    private final TagMapper tagMapper;
    private final DiaryCryptoUtil diaryCryptoUtil;

    @Override
    public IPage<SearchResponse> search(Long userId, SearchRequest request) {
        Page<Diary> page = new Page<>(request.getPage(), request.getSize());

        IPage<Diary> diaryPage = diaryMapper.searchDiaries(
                page,
                userId,
                request.getKeyword(),
                request.getMood(),
                request.getStartDate(),
                request.getEndDate(),
                request.getTagIds(),
                request.getIsFavorited()
        );

        IPage<SearchResponse> responsePage = new Page<>(
                diaryPage.getCurrent(),
                diaryPage.getSize(),
                diaryPage.getTotal()
        );

        List<SearchResponse> responseList = diaryPage.getRecords().stream()
                .map(diary -> convertToSearchResponse(diary, request.getKeyword()))
                .collect(Collectors.toList());

        responsePage.setRecords(responseList);

        return responsePage;
    }

    private SearchResponse convertToSearchResponse(Diary diary, String keyword) {
        SearchResponse response = new SearchResponse();
        BeanUtils.copyProperties(diary, response);

        List<DiaryImage> images = diaryImageMapper.selectList(new LambdaQueryWrapper<DiaryImage>()
                .eq(DiaryImage::getDiaryId, diary.getId())
                .orderByAsc(DiaryImage::getSortOrder));
        response.setImages(images.stream().map(this::convertToDiaryImageResponse).collect(Collectors.toList()));

        List<Tag> tags = tagMapper.selectByDiaryId(diary.getId());
        response.setTags(tags.stream().map(this::convertToTagResponse).collect(Collectors.toList()));

        String content = diaryCryptoUtil.plainContentOrNull(diary);
        response.setContent(content);
        response.setHighlightTitle(highlight(diary.getTitle(), keyword));
        response.setHighlightContent(highlight(content, keyword));

        return response;
    }

    private String highlight(String text, String keyword) {
        if (!StringUtils.hasText(keyword) || !StringUtils.hasText(text)) {
            String snippet = text != null && text.length() > 200 ? text.substring(0, 200) + "..." : text;
            return snippet;
        }

        String snippet = text.length() > 200 ? text.substring(0, 200) + "..." : text;

        return snippet.replaceAll(
                "(?i)" + Pattern.quote(keyword),
                "<em>" + keyword + "</em>"
        );
    }

    private DiaryImageResponse convertToDiaryImageResponse(DiaryImage image) {
        DiaryImageResponse response = new DiaryImageResponse();
        BeanUtils.copyProperties(image, response);
        return response;
    }

    private TagResponse convertToTagResponse(Tag tag) {
        TagResponse response = new TagResponse();
        BeanUtils.copyProperties(tag, response);
        return response;
    }
}
