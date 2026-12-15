package com.memorybox.module.upload.service;

import com.memorybox.module.upload.dto.UploadResponse;
import org.springframework.web.multipart.MultipartFile;

public interface UploadService {

    /**
     * 上传图片
     */
    UploadResponse uploadImage(MultipartFile file);

    /**
     * 批量上传图片
     */
    UploadResponse[] uploadImages(MultipartFile[] files);
}
