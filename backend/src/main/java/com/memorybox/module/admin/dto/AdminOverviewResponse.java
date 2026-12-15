package com.memorybox.module.admin.dto;

import lombok.Data;

@Data
public class AdminOverviewResponse {

    private Long totalUsers;

    private Long activeUsersToday;

    private Long totalDiaries;

    private Long aiCallsToday;
}
