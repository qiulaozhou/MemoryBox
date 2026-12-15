package com.memorybox.module.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.memorybox.module.diary.entity.Diary;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Mapper
public interface DiaryMapper extends BaseMapper<Diary> {

    /**
     * 分页查询日记列表（支持多条件筛选）
     */
    IPage<Diary> selectDiaryPage(
            Page<Diary> page,
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("mood") String mood,
            @Param("tagId") Long tagId,
            @Param("isFavorited") Boolean isFavorited,
            @Param("keyword") String keyword,
            @Param("orderBy") String orderBy,
            @Param("orderDir") String orderDir
    );

    /**
     * 游标分页查询时间轴
     */
    List<Diary> selectTimeline(@Param("userId") Long userId,
                                @Param("cursorDate") String cursorDate,
                                @Param("cursorId") Long cursorId,
                                @Param("size") int size);

    /**
     * 查询那年今日
     */
    List<Diary> selectOnThisDay(@Param("userId") Long userId,
                                 @Param("month") int month,
                                 @Param("day") int day);

    /**
     * 分页查询回收站列表
     */
    IPage<Diary> selectTrashPage(IPage<Diary> page,
                                  @Param("userId") Long userId);

    /**
     * 分页查询收藏列表
     */
    IPage<Diary> selectFavoritePage(IPage<Diary> page,
                                     @Param("userId") Long userId);

    /**
     * 搜索日记（支持全文检索、标签、心情、日期范围等）
     */
    IPage<Diary> searchDiaries(
            IPage<Diary> page,
            @Param("userId") Long userId,
            @Param("keyword") String keyword,
            @Param("mood") String mood,
            @Param("startDate") String startDate,
            @Param("endDate") String endDate,
            @Param("tagIds") List<Long> tagIds,
            @Param("isFavorited") Boolean isFavorited);

    /**
     * 统计总篇数和总字数
     */
    Map<String, Object> selectStatsSummary(@Param("userId") Long userId);

    /**
     * 统计图片总数
     */
    Long selectTotalImages(@Param("userId") Long userId);

    /**
     * 近30天心情分布
     */
    List<Map<String, Object>> selectMoodDistribution(@Param("userId") Long userId);

    /**
     * 近364天每日日记数量（热力图数据）
     */
    List<Map<String, Object>> selectDailyHeatmap(@Param("userId") Long userId);

    /**
     * 查询所有日记日期（用于计算连续天数）
     */
    List<LocalDate> selectAllDiaryDates(@Param("userId") Long userId);

    @Delete("DELETE FROM diaries WHERE id = #{id}")
    int hardDeleteById(@Param("id") Long id);
}
