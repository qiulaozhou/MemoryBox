package com.memorybox.module.export.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.itextpdf.text.*;
import com.itextpdf.text.pdf.BaseFont;
import com.itextpdf.text.pdf.PdfWriter;
import com.itextpdf.text.pdf.draw.LineSeparator;
import com.memorybox.common.util.DiaryCryptoUtil;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.entity.Tag;
import com.memorybox.module.diary.mapper.DiaryMapper;
import com.memorybox.module.diary.mapper.TagMapper;
import com.memorybox.module.export.service.ExportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExportServiceImpl implements ExportService {

    private final DiaryMapper diaryMapper;
    private final TagMapper tagMapper;
    private final DiaryCryptoUtil diaryCryptoUtil;

    private List<Diary> getDiaries(Long userId, String startDate, String endDate) {
        LambdaQueryWrapper<Diary> wrapper = new LambdaQueryWrapper<Diary>()
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt)
                .orderByAsc(Diary::getDiaryDate);
        if (StringUtils.hasText(startDate)) {
            wrapper.ge(Diary::getDiaryDate, LocalDate.parse(startDate));
        }
        if (StringUtils.hasText(endDate)) {
            wrapper.le(Diary::getDiaryDate, LocalDate.parse(endDate));
        }
        return diaryMapper.selectList(wrapper);
    }

    @Override
    public void exportTxt(Long userId, String startDate, String endDate,
                          OutputStream out) throws IOException {
        List<Diary> diaries = getDiaries(userId, startDate, endDate);
        BufferedWriter writer = new BufferedWriter(
                new OutputStreamWriter(out, StandardCharsets.UTF_8));

        writer.write("═══════════════════════════════════");
        writer.newLine();
        writer.write("       记忆盒子 · Memory Box");
        writer.newLine();
        writer.write("       我的日记导出文件");
        writer.newLine();
        writer.write("       导出时间：" + LocalDate.now());
        writer.newLine();
        writer.write("═══════════════════════════════════");
        writer.newLine();
        writer.newLine();

        for (Diary diary : diaries) {
            writer.write("【" + diary.getDiaryDate() + "】");
            if (StringUtils.hasText(diary.getTitle())) {
                writer.write(" " + diary.getTitle());
            }
            writer.newLine();

            StringBuilder meta = new StringBuilder();
            if (StringUtils.hasText(diary.getMood())) {
                meta.append("心情：").append(diary.getMood()).append("  ");
            }
            if (StringUtils.hasText(diary.getWeather())) {
                meta.append("天气：").append(diary.getWeather()).append("  ");
            }
            if (StringUtils.hasText(diary.getLocationCity())) {
                meta.append("位置：").append(diary.getLocationCity());
            }
            if (meta.length() > 0) {
                writer.write(meta.toString());
                writer.newLine();
            }

            List<Tag> tags = tagMapper.selectByDiaryId(diary.getId());
            if (!tags.isEmpty()) {
                String tagStr = tags.stream()
                        .map(Tag::getName)
                        .collect(Collectors.joining(" · "));
                writer.write("标签：" + tagStr);
                writer.newLine();
            }

            writer.newLine();

            String content = diaryCryptoUtil.plainContentOrNull(diary);
            if (StringUtils.hasText(content)) {
                writer.write(content);
                writer.newLine();
            }

            writer.newLine();
            writer.write("───────────────────────────────────");
            writer.newLine();
            writer.newLine();
        }

        writer.write("共导出 " + diaries.size() + " 篇日记");
        writer.newLine();
        writer.flush();
    }

    @Override
    public void exportPdf(Long userId, String startDate, String endDate,
                          OutputStream out) throws IOException {
        List<Diary> diaries = getDiaries(userId, startDate, endDate);

        try {
            Document document = new Document(PageSize.A4, 60, 60, 60, 60);
            PdfWriter.getInstance(document, out);
            document.open();

            BaseFont baseFont = BaseFont.createFont(
                    "STSongStd-Light",
                    "UniGB-UCS2-H",
                    BaseFont.NOT_EMBEDDED);
            Font titleFont  = new Font(baseFont, 20, Font.BOLD);
            Font headerFont = new Font(baseFont, 14, Font.BOLD);
            Font metaFont   = new Font(baseFont, 10, Font.NORMAL,
                    new BaseColor(120, 100, 80));
            Font bodyFont   = new Font(baseFont, 12, Font.NORMAL);
            Font divFont    = new Font(baseFont, 10, Font.NORMAL,
                    new BaseColor(180, 160, 140));

            Paragraph cover = new Paragraph("记忆盒子 · Memory Box", titleFont);
            cover.setAlignment(Element.ALIGN_CENTER);
            cover.setSpacingAfter(10);
            document.add(cover);

            Paragraph subTitle = new Paragraph(
                    "我的日记导出文件  " + LocalDate.now(), metaFont);
            subTitle.setAlignment(Element.ALIGN_CENTER);
            subTitle.setSpacingAfter(30);
            document.add(subTitle);

            LineSeparator line = new LineSeparator();
            line.setLineColor(new BaseColor(196, 135, 42));
            document.add(new Chunk(line));
            document.add(Chunk.NEWLINE);
            document.add(Chunk.NEWLINE);

            for (Diary diary : diaries) {
                String titleText = "【" + diary.getDiaryDate() + "】";
                if (StringUtils.hasText(diary.getTitle())) {
                    titleText += "  " + diary.getTitle();
                }
                Paragraph diaryTitle = new Paragraph(titleText, headerFont);
                diaryTitle.setSpacingBefore(16);
                diaryTitle.setSpacingAfter(6);
                document.add(diaryTitle);

                StringBuilder meta = new StringBuilder();
                if (StringUtils.hasText(diary.getMood())) {
                    meta.append("心情：").append(diary.getMood()).append("   ");
                }
                if (StringUtils.hasText(diary.getWeather())) {
                    meta.append("天气：").append(diary.getWeather()).append("   ");
                }
                if (StringUtils.hasText(diary.getLocationCity())) {
                    meta.append(diary.getLocationCity());
                }
                if (meta.length() > 0) {
                    Paragraph metaPara = new Paragraph(meta.toString(), metaFont);
                    metaPara.setSpacingAfter(4);
                    document.add(metaPara);
                }

                List<Tag> tags = tagMapper.selectByDiaryId(diary.getId());
                if (!tags.isEmpty()) {
                    String tagStr = "# " + tags.stream()
                            .map(Tag::getName)
                            .collect(Collectors.joining("  # "));
                    Paragraph tagPara = new Paragraph(tagStr, metaFont);
                    tagPara.setSpacingAfter(8);
                    document.add(tagPara);
                }

                String content = diaryCryptoUtil.plainContentOrNull(diary);
                if (StringUtils.hasText(content)) {
                    Paragraph body = new Paragraph(content, bodyFont);
                    body.setLeading(20);
                    body.setSpacingAfter(12);
                    document.add(body);
                }

                Paragraph divider = new Paragraph("· · ·", divFont);
                divider.setAlignment(Element.ALIGN_CENTER);
                divider.setSpacingAfter(8);
                document.add(divider);
            }

            Paragraph footer = new Paragraph(
                    "共导出 " + diaries.size() + " 篇日记", metaFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(20);
            document.add(footer);

            document.close();

        } catch (DocumentException e) {
            throw new IOException("PDF生成失败：" + e.getMessage(), e);
        }
    }
}
