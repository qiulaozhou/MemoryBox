package com.memorybox.module.search.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.search.dto.SearchRequest;
import com.memorybox.module.search.dto.SearchResponse;
import com.memorybox.module.search.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    @GetMapping
    public Result<IPage<SearchResponse>> search(@ModelAttribute SearchRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(searchService.search(userId, request));
    }
}
