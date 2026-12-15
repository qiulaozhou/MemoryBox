package com.memorybox.module.export.service;

import java.io.IOException;
import java.io.OutputStream;

public interface ExportService {

    void exportTxt(Long userId, String startDate, String endDate, OutputStream out) throws IOException;

    void exportPdf(Long userId, String startDate, String endDate, OutputStream out) throws IOException;
}
