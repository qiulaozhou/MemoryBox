package com.memorybox.module.diary.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class UpdateDiaryRequest {

    private String title;

    private String content;

    private LocalDate diaryDate;

    @Size(max = 20, message = "心情标识长度不能超过20")
    private String mood;

    @Size(max = 20, message = "天气标识长度不能超过20")
    private String weather;

    @Size(max = 100, message = "城市名称长度不能超过100")
    private String locationCity;

    private BigDecimal locationLat;

    private BigDecimal locationLng;

    private Boolean isPrivate;

    private Boolean isFavorited;

    private Boolean isEncrypted;

    private List<Long> tagIds;

    private List<String> imageUrls;
}
