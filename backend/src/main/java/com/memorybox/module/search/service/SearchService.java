package com.memorybox.module.search.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.module.search.dto.SearchRequest;
import com.memorybox.module.search.dto.SearchResponse;

public interface SearchService {

    /**
     * 搜索日记
     */
    IPage<SearchResponse> search(Long userId, SearchRequest request);
}
