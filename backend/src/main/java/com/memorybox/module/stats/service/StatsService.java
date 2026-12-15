package com.memorybox.module.stats.service;

import com.memorybox.module.stats.dto.StatsOverviewResponse;
import com.memorybox.module.stats.dto.StatsInsightsResponse;

public interface StatsService {

    /**
     * 获取统计概览
     */
    StatsOverviewResponse getOverview(Long userId);

    StatsInsightsResponse getInsights(Long userId);
}
