package com.memorybox.module.upload.service.impl;

import com.memorybox.common.exception.BusinessException;
import com.memorybox.module.admin.entity.AdminSystemSettings;
import com.memorybox.module.admin.mapper.AdminSystemSettingsMapper;
import com.memorybox.module.upload.dto.UploadResponse;
import com.memorybox.module.upload.service.UploadService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class LocalUploadServiceImpl implements UploadService {

    private static final long MB = 1024L * 1024L;
    private static final int DEFAULT_MAX_FILE_SIZE_MB = 10;
    private static final String[] ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "gif", "webp"};

    @Value("${upload.path:uploads}")
    private String defaultUploadPath;

    @Value("${upload.base-url:http://localhost:8081}")
    private String baseUrl;

    private final AdminSystemSettingsMapper adminSystemSettingsMapper;

    @Override
    public UploadResponse uploadImage(MultipartFile file) {
        UploadRuntimeSettings runtimeSettings = resolveUploadRuntimeSettings();

        if (file == null || file.isEmpty()) {
            throw BusinessException.of("文件不能为空");
        }

        long maxSize = (long) runtimeSettings.maxFileSizeMb * MB;
        if (file.getSize() > maxSize) {
            throw BusinessException.of("文件大小不能超过" + runtimeSettings.maxFileSizeMb + "MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw BusinessException.of("文件名不能为空");
        }

        String extension = getFileExtension(originalFilename);
        if (!isAllowedExtension(extension)) {
            throw BusinessException.of("不支持的文件格式，仅支持：" + String.join(", ", ALLOWED_EXTENSIONS));
        }

        String dateFolder = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String fileName = UUID.randomUUID().toString() + "." + extension;
        String relativePath = "images/" + dateFolder + "/" + fileName;
        Path fullPath = Paths.get(runtimeSettings.uploadPath, relativePath);

        try {
            Files.createDirectories(fullPath.getParent());
            file.transferTo(fullPath.toFile());
            log.info("Upload file success: {}", fullPath);
            String fileUrl = baseUrl + "/uploads/" + relativePath;
            return new UploadResponse(fileUrl, originalFilename, file.getSize());
        } catch (IOException e) {
            log.error("Upload file failed", e);
            throw BusinessException.of("文件上传失败");
        }
    }

    @Override
    public UploadResponse[] uploadImages(MultipartFile[] files) {
        if (files == null || files.length == 0) {
            throw BusinessException.of("文件不能为空");
        }
        if (files.length > 9) {
            throw BusinessException.of("最多只能上传9张图片");
        }

        UploadResponse[] responses = new UploadResponse[files.length];
        for (int i = 0; i < files.length; i++) {
            responses[i] = uploadImage(files[i]);
        }
        return responses;
    }

    private String getFileExtension(String filename) {
        int lastDotIndex = filename.lastIndexOf('.');
        if (lastDotIndex == -1) {
            return "";
        }
        return filename.substring(lastDotIndex + 1).toLowerCase();
    }

    private boolean isAllowedExtension(String extension) {
        for (String allowed : ALLOWED_EXTENSIONS) {
            if (allowed.equalsIgnoreCase(extension)) {
                return true;
            }
        }
        return false;
    }

    private UploadRuntimeSettings resolveUploadRuntimeSettings() {
        String uploadPath = defaultUploadPath;
        int maxFileSizeMb = DEFAULT_MAX_FILE_SIZE_MB;

        try {
            AdminSystemSettings settings = adminSystemSettingsMapper.selectById(1L);
            if (settings != null) {
                if (StringUtils.hasText(settings.getUploadPath())) {
                    uploadPath = settings.getUploadPath().trim();
                }
                if (settings.getUploadMaxFileSizeMb() != null && settings.getUploadMaxFileSizeMb() > 0) {
                    maxFileSizeMb = settings.getUploadMaxFileSizeMb();
                }
            }
        } catch (Exception ex) {
            log.warn("Load upload settings from admin_system_settings failed, fallback to yml", ex);
        }

        return new UploadRuntimeSettings(uploadPath, maxFileSizeMb);
    }

    private record UploadRuntimeSettings(String uploadPath, int maxFileSizeMb) {
    }
}

