package com.memorybox.module.export.controller;

import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.export.service.ExportService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/export")
@RequiredArgsConstructor
public class ExportController {

    private final ExportService exportService;

    @GetMapping("/txt")
    public void exportTxt(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            HttpServletResponse response) throws IOException {
        Long userId = SecurityUtil.requireCurrentUserId();
        response.setContentType("text/plain;charset=UTF-8");
        response.setHeader("Content-Disposition",
                "attachment;filename=\"memory-box-diaries.txt\"");
        exportService.exportTxt(userId, startDate, endDate, response.getOutputStream());
    }

    @GetMapping("/pdf")
    public void exportPdf(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            HttpServletResponse response) throws IOException {
        Long userId = SecurityUtil.requireCurrentUserId();
        response.setContentType("application/pdf");
        response.setHeader("Content-Disposition",
                "attachment;filename=\"memory-box-diaries.pdf\"");
        exportService.exportPdf(userId, startDate, endDate, response.getOutputStream());
    }
}
