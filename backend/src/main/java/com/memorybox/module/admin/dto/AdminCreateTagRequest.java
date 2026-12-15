package com.memorybox.module.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminCreateTagRequest {

    private Long userId;

    @NotBlank(message = "标签名称不能为空")
    @Size(max = 50, message = "标签名称长度不能超过50")
    private String name;

    @Size(max = 7, message = "颜色值长度不能超过7")
    private String color;

    @Size(max = 50, message = "图标长度不能超过50")
    private String icon;

    private Integer sortOrder;

    private Boolean isPreset;
}
