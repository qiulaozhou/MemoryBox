package com.memorybox.module.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.memorybox.module.admin.dto.AdminTagResponse;
import com.memorybox.module.diary.entity.Tag;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TagMapper extends BaseMapper<Tag> {

    /**
     * 查询日记的所有标签
     */
    @Select("SELECT t.* FROM tags t " +
            "INNER JOIN diary_tags dt ON t.id = dt.tag_id " +
            "WHERE dt.diary_id = #{diaryId}")
    List<Tag> selectByDiaryId(@Param("diaryId") Long diaryId);

    /**
     * 查询用户的标签列表（带日记数量）
     */
    List<Tag> selectUserTagsWithCount(@Param("userId") Long userId);

    /**
     * 管理端分页查询标签（带用户信息与日记数量）
     */
    IPage<AdminTagResponse> selectAdminTagPage(
            Page<AdminTagResponse> page,
            @Param("keyword") String keyword,
            @Param("userId") Long userId,
            @Param("isPreset") Boolean isPreset
    );

    /**
     * 管理端查询单个标签详情
     */
    AdminTagResponse selectAdminTagById(@Param("id") Long id);
}
