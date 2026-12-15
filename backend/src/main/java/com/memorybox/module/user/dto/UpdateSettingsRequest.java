package com.memorybox.module.user.dto;

import lombok.Data;

@Data
public class UpdateSettingsRequest {

    private Boolean notifyOnThisDay;

    private Boolean notifyWriteReminder;

    private String remindTime;

    private Boolean defaultPrivate;

    private Boolean encryptContent;

    private String theme;

    private String language;

    private String aiPolishStyle;

    private String aiPolishLevel;

    private Boolean aiEmotionAuto;

    private Boolean aiTagSuggest;
}
