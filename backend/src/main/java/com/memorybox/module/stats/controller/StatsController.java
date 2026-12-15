package com.memorybox.module.stats.controller;

import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.stats.dto.StatsInsightsResponse;
import com.memorybox.module.stats.dto.StatsOverviewResponse;
import com.memorybox.module.stats.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping("/overview")
    public Result<StatsOverviewResponse> getOverview() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(statsService.getOverview(userId));
    }

    @GetMapping("/insights")
    public Result<StatsInsightsResponse> getInsights() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(statsService.getInsights(userId));
    }
}
