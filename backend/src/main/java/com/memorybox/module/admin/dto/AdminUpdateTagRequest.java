package com.memorybox.module.admin.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminUpdateTagRequest {

    @Size(max = 50, message = "标签名称长度不能超过50")
    private String name;

    @Size(max = 7, message = "颜色值长度不能超过7")
    private String color;

    @Size(max = 50, message = "图标长度不能超过50")
    private String icon;

    private Integer sortOrder;

    private Boolean isPreset;
}
