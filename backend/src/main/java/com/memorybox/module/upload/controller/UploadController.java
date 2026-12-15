package com.memorybox.module.upload.controller;

import com.memorybox.common.result.Result;
import com.memorybox.module.upload.dto.UploadResponse;
import com.memorybox.module.upload.service.UploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/upload")
@RequiredArgsConstructor
public class UploadController {

    private final UploadService uploadService;

    @PostMapping("/image")
    public Result<UploadResponse> uploadImage(@RequestParam("file") MultipartFile file) {
        UploadResponse response = uploadService.uploadImage(file);
        return Result.success(response);
    }

    @PostMapping("/images")
    public Result<UploadResponse[]> uploadImages(@RequestParam("files") MultipartFile[] files) {
        UploadResponse[] responses = uploadService.uploadImages(files);
        return Result.success(responses);
    }
}
